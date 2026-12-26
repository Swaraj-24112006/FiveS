import React, { useEffect, useState } from 'react';
import { fiveSApi } from '../api/fiveSApi';
import { ApiError } from '../api/client';
import { Modal } from '../../../ui';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';
import type { CapaTicketItem } from '../types';
import { StatusBadge } from './StatusBadge';

interface TicketHistoryModalProps {
  ticketId: number;
  onClose: () => void;
  onInspectPhoto: (opts: { photoId?: string; title: string; subtitle?: string }) => void;
}

export const TicketHistoryModal: React.FC<TicketHistoryModalProps> = ({
  ticketId,
  onClose,
  onInspectPhoto,
}) => {
  const [detail, setDetail] = useState<CapaTicketItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fiveSApi
      .getTicketDetail(ticketId)
      .then(setDetail)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Unable to load ticket history.'));
  }, [ticketId]);

  return (
    <Modal
      title={detail ? `Ticket history — ${detail.code}` : 'Ticket history'}
      subtitle={detail ? `${detail.sub_line} · Shift ${detail.shift} · ${detail.category_label}` : undefined}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="p-4 overflow-y-auto space-y-3">
        {error ? (
          <div className="text-[11px]" style={{ color: 'var(--status-danger)' }}>{error}</div>
        ) : !detail ? (
          <div className="text-[11px]" style={{ color: 'var(--text-muted)' }}>Loading ticket history...</div>
        ) : (
          <>
            <div className="p-2.5 rounded border flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
              <div>
                <div className="font-bold">{detail.description}</div>
                <div style={{ color: 'var(--text-muted)' }}>
                  Owner: {detail.assigned_owner_display_name} · Verifier: {detail.verifier_display_name} · Manager: {detail.mf_manager_display_name}
                </div>
              </div>
              <StatusBadge status={detail.status} />
            </div>

            <div className="space-y-2">
              {(detail.events || []).map((ev) => (
                <div
                  key={ev.id}
                  className="p-2.5 rounded border flex flex-wrap items-center justify-between gap-3 text-[11px]"
                  style={{ borderColor: 'var(--border-subtle)' }}
                >
                  <div className="space-y-0.5 flex-1 min-w-[220px]">
                    <div className="font-bold">
                      {ev.action} ({ev.from_status ? `${ev.from_status} -> ` : ''}{ev.to_status})
                    </div>
                    <div style={{ color: 'var(--text-muted)' }}>
                      {ev.actor_display_name} · {new Date(ev.created_at).toLocaleString()}
                    </div>
                    {ev.note && <div>{ev.note}</div>}
                  </div>
                  {ev.photo_id && (
                    <AuthenticatedPhoto
                      photoId={ev.photo_id}
                      alt={ev.action}
                      className="w-16 h-12 object-cover rounded border cursor-pointer"
                      style={{ borderColor: 'var(--border-subtle)' }}
                      onClick={() =>
                        onInspectPhoto({
                          photoId: ev.photo_id || undefined,
                          title: `${detail.code} · ${ev.action}`,
                          subtitle: ev.actor_display_name,
                        })
                      }
                    />
                  )}
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </Modal>
  );
};
