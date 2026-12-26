import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Camera, CheckCircle2, Clock, History, ThumbsDown, ThumbsUp } from 'lucide-react';
import type { AuthUser } from '../../../lib/auth';
import { Button, Card, Modal } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';
import type { CapaStatus, CapaTicketItem, ZoneCode, ZoneItem } from '../types';
import { StatusBadge } from './StatusBadge';
import { TicketHistoryModal } from './TicketHistoryModal';

interface CapaTrackerProps {
  user: AuthUser;
  zones: ZoneItem[];
  tickets: CapaTicketItem[];
  myActions: CapaTicketItem[];
  onOpenClosure: (ticket: CapaTicketItem) => void;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'alert') => void;
  onInspectPhoto: (opts: { photoId?: string; title: string; subtitle?: string }) => void;
}

export const CapaTracker: React.FC<CapaTrackerProps> = ({
  user,
  zones,
  tickets,
  myActions,
  onOpenClosure,
  onRefresh,
  onNotify,
  onInspectPhoto,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'MY_ACTIONS' | CapaStatus>('ALL');
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [historyTicketId, setHistoryTicketId] = useState<number | null>(null);
  const [actionModal, setActionModal] = useState<{
    kind: 'REJECT' | 'ESCALATE';
    ticket: CapaTicketItem;
  } | null>(null);
  const [actionNote, setActionNote] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);

  const visibleTickets = useMemo(() => {
    const source = statusFilter === 'MY_ACTIONS' ? myActions : tickets;
    return source
      .filter((t) => (zoneFilter === 'ALL' ? true : t.zone === zoneFilter))
      .filter((t) => (statusFilter === 'ALL' || statusFilter === 'MY_ACTIONS' ? true : t.status === statusFilter));
  }, [tickets, myActions, statusFilter, zoneFilter]);

  const canUploadAfter = (t: CapaTicketItem) => {
    if (t.status === 'OPEN_PENDING_CLOSURE') {
      return user.five_s_role === 'team_leader' && t.assigned_owner_username === user.username;
    }
    if (t.status === 'ESCALATED_TO_MANAGER') {
      return (
        user.five_s_role === 'mf_manager' &&
        t.mf_manager_username === user.username &&
        !t.tat.awaiting_coordinator_signoff
      );
    }
    return false;
  };

  const canVerifyOrReject = (t: CapaTicketItem) => {
    if (t.after_uploaded_by_username && t.after_uploaded_by_username === user.username) {
      return false;
    }
    if (t.status === 'PENDING_VERIFICATION') {
      return user.five_s_role === 'shift_supervisor' && t.verifier_username === user.username;
    }
    if (t.status === 'ESCALATED_TO_MANAGER') {
      return user.five_s_role === 'coordinator' && t.tat.awaiting_coordinator_signoff;
    }
    return false;
  };

  const canEscalate = (t: CapaTicketItem) =>
    (t.status === 'OPEN_PENDING_CLOSURE' || t.status === 'PENDING_VERIFICATION') &&
    user.five_s_role === 'shift_supervisor' &&
    t.verifier_username === user.username;

  const handleApprove = async (t: CapaTicketItem) => {
    setBusyId(t.id);
    try {
      await fiveSApi.approveTicket(t.id, 'Verified closed');
      onNotify(`Ticket ${t.code} verified and closed.`, 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to approve ticket.', 'alert');
    } finally {
      setBusyId(null);
    }
  };

  const handleModalSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!actionModal || actionNote.trim().length < 5) return;
    setBusyId(actionModal.ticket.id);
    try {
      if (actionModal.kind === 'REJECT') {
        await fiveSApi.rejectTicket(actionModal.ticket.id, actionNote.trim());
        onNotify(`Ticket ${actionModal.ticket.code} rejected for rework.`, 'alert');
      } else {
        await fiveSApi.escalateTicket(actionModal.ticket.id, actionNote.trim());
        onNotify(`Ticket ${actionModal.ticket.code} escalated to Minifactory Manager & Coordinator.`, 'alert');
      }
      setActionModal(null);
      setActionNote('');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Action failed.', 'alert');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3 pb-16 sm:pb-4">
      <Card className="px-3 py-2">
        <div className="flex flex-wrap items-center gap-1.5 text-[10.5px] font-bold">
          <span className="uppercase" style={{ color: 'var(--text-muted)' }}>Plant 5S Flow:</span>
          <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
            1. Auditor / Initiator
          </span>
          <span>→</span>
          <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--status-warning-soft)', color: 'var(--status-warning)' }}>
            2. MF Shift TL (After Photo)
          </span>
          <span>→</span>
          <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--status-success-soft)', color: 'var(--status-success)' }}>
            3. Shift Supervisor (Verify / Escalate)
          </span>
          <span>→</span>
          <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--status-danger-soft)', color: 'var(--status-danger)' }}>
            4. MF Manager &amp; 5S Coordinator
          </span>
        </div>
      </Card>

      <Card
        title={`CAPA & turnaround queue (${visibleTickets.length} tickets)`}
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'ALL', label: 'All' },
                { id: 'MY_ACTIONS', label: `My actions (${myActions.length})` },
                { id: 'OPEN_PENDING_CLOSURE', label: 'With shift TL' },
                { id: 'PENDING_VERIFICATION', label: 'Supervisor verify' },
                { id: 'ESCALATED_TO_MANAGER', label: 'Escalated' },
                { id: 'VERIFIED_CLOSED', label: 'Closed' },
              ] as const
            ).map((f) => (
              <Button
                key={f.id}
                type="button"
                size="sm"
                variant={statusFilter === f.id ? 'primary' : 'secondary'}
                onClick={() => setStatusFilter(f.id)}
              >
                {f.label}
              </Button>
            ))}
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="h-[28px] px-2 text-[11px] field-input"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.code}
                </option>
              ))}
            </select>
          </div>
        }
      >
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Sub-line / Shift</th>
                <th>Issue & notes</th>
                <th>Governance chain</th>
                <th className="text-center">Photos</th>
                <th className="text-right">TAT</th>
                <th>Stage</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {visibleTickets.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8" style={{ color: 'var(--text-muted)' }}>
                    No tickets match the selected filter.
                  </td>
                </tr>
              ) : (
                visibleTickets.map((t) => (
                  <tr key={t.id}>
                    <td className="font-bold tabular-nums whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => setHistoryTicketId(t.id)}
                        className="underline cursor-pointer inline-flex items-center gap-1"
                        style={{ color: 'var(--accent-primary)' }}
                      >
                        <History className="w-3 h-3" /> {t.code}
                      </button>
                      <div className="text-[10px] font-normal" style={{ color: 'var(--text-muted)' }}>{t.date}</div>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-bold">{t.sub_line}</div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {t.zone} · Shift {t.shift}
                      </div>
                    </td>
                    <td className="max-w-[260px]">
                      <div className="text-[10px] font-semibold" style={{ color: 'var(--accent-navy)' }}>
                        {t.category_label}
                      </div>
                      <div>{t.description}</div>
                      {t.closure_notes && (
                        <div className="text-[10px] mt-0.5" style={{ color: 'var(--status-success)' }}>
                          Fix: {t.closure_notes}
                        </div>
                      )}
                      {t.escalation_reason && (
                        <div className="text-[10px] mt-0.5" style={{ color: 'var(--status-danger)' }}>
                          Escalation: {t.escalation_reason}
                        </div>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-[10px]">
                      <div>Init: {t.initiator_display_name}</div>
                      <div>TL: {t.assigned_owner_display_name}</div>
                      <div>Sup: {t.verifier_display_name}</div>
                      <div>Mgr: {t.mf_manager_display_name}</div>
                      <div>Coord: {t.coordinator_display_name}</div>
                    </td>
                    <td>
                      <div className="flex items-center justify-center gap-1.5">
                        <AuthenticatedPhoto
                          photoId={t.before_photo_id}
                          alt="Before"
                          className="w-14 h-10 object-cover rounded border cursor-pointer"
                          style={{ borderColor: 'var(--status-orange)' }}
                          onClick={() => onInspectPhoto({ photoId: t.before_photo_id, title: `${t.code} Before` })}
                        />
                        {t.after_photo_id && (
                          <AuthenticatedPhoto
                            photoId={t.after_photo_id}
                            alt="After"
                            className="w-14 h-10 object-cover rounded border cursor-pointer"
                            style={{ borderColor: 'var(--status-success)' }}
                            onClick={() =>
                              onInspectPhoto({ photoId: t.after_photo_id || undefined, title: `${t.code} After` })
                            }
                          />
                        )}
                      </div>
                    </td>
                    <td className="text-right tabular-nums whitespace-nowrap">
                      <div className="font-bold inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {t.tat.formatted_actual}
                      </div>
                      <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                        {t.tat.tat_mark}/100 ({t.tat.band})
                      </div>
                    </td>
                    <td className="whitespace-nowrap">
                      <StatusBadge status={t.status} />
                      {t.rework_count > 0 && (
                        <div className="text-[10px] font-semibold mt-0.5" style={{ color: 'var(--status-danger)' }}>
                          Rework x{t.rework_count}
                        </div>
                      )}
                    </td>
                    <td className="text-right whitespace-nowrap">
                      <div className="inline-flex flex-col items-end gap-1">
                        {canUploadAfter(t) && (
                          <Button type="button" size="sm" variant="success" onClick={() => onOpenClosure(t)}>
                            <Camera className="w-3 h-3" />
                            {t.status === 'ESCALATED_TO_MANAGER' ? 'Manager after photo' : 'Upload after photo'}
                          </Button>
                        )}
                        {canVerifyOrReject(t) && (
                          <div className="inline-flex items-center gap-1">
                            <Button
                              type="button"
                              size="sm"
                              variant="primary"
                              disabled={busyId === t.id}
                              onClick={() => handleApprove(t)}
                            >
                              <ThumbsUp className="w-3 h-3" /> Approve
                            </Button>
                            <Button
                              type="button"
                              size="sm"
                              variant="danger"
                              disabled={busyId === t.id}
                              onClick={() => {
                                setActionModal({ kind: 'REJECT', ticket: t });
                                setActionNote('');
                              }}
                            >
                              <ThumbsDown className="w-3 h-3" /> Reject
                            </Button>
                          </div>
                        )}
                        {canEscalate(t) && (
                          <Button
                            type="button"
                            size="sm"
                            variant="danger"
                            onClick={() => {
                              setActionModal({ kind: 'ESCALATE', ticket: t });
                              setActionNote('');
                            }}
                          >
                            <ArrowUpRight className="w-3 h-3" /> Escalate
                          </Button>
                        )}
                        {t.status === 'VERIFIED_CLOSED' && (
                          <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: 'var(--status-success)' }}>
                            <CheckCircle2 className="w-3.5 h-3.5" /> Closed
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      {historyTicketId !== null && (
        <TicketHistoryModal
          ticketId={historyTicketId}
          onClose={() => setHistoryTicketId(null)}
          onInspectPhoto={onInspectPhoto}
        />
      )}

      {actionModal && (
        <Modal
          title={`${actionModal.kind === 'REJECT' ? 'Reject closure' : 'Escalate ticket'} — ${actionModal.ticket.code}`}
          onClose={() => setActionModal(null)}
          maxWidthClass="max-w-lg"
        >
          <form onSubmit={handleModalSubmit} className="p-4 space-y-3">
            <div>
              <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                Reason (minimum 5 characters)
              </label>
              <textarea
                rows={3}
                value={actionNote}
                onChange={(e) => setActionNote(e.target.value)}
                className="w-full p-2 text-[11px] field-input"
                required
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="secondary" onClick={() => setActionModal(null)}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="danger"
                disabled={actionNote.trim().length < 5 || busyId === actionModal.ticket.id}
              >
                Confirm
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
};
