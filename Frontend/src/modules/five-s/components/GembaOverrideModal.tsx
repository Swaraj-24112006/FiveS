import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { AuthUser } from '../../../lib/auth';
import { Button, Modal } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { AuditRecordItem, FiveSCategory, ShiftAssignmentItem, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { createClientRequestId, getCurrentIstShift } from '../utils/assets';
import { LiveCameraCapture } from './LiveCameraCapture';

interface GembaOverrideModalProps {
  user: AuthUser;
  zone: ZoneItem;
  selectedDate: string;
  latestAudit: AuditRecordItem | null;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'alert') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const GembaOverrideModal: React.FC<GembaOverrideModalProps> = ({
  user,
  zone,
  selectedDate,
  latestAudit,
  onClose,
  onSaved,
  onNotify,
  onInspectPhoto,
}) => {
  const allowedShifts = useMemo(() => {
    const all: ShiftCode[] = ['A', 'B', 'C'];
    if (user.five_s_shifts.includes('ALL')) return all;
    const filtered = all.filter((s) => user.five_s_shifts.includes(s));
    return filtered.length > 0 ? filtered : all;
  }, [user.five_s_shifts]);

  const initialShift: ShiftCode =
    latestAudit?.shift && allowedShifts.includes(latestAudit.shift)
      ? latestAudit.shift
      : allowedShifts.includes(getCurrentIstShift())
        ? getCurrentIstShift()
        : allowedShifts[0];

  const [outcome, setOutcome] = useState<'MISMATCH_PENALTY' | 'CONFIRMED'>('MISMATCH_PENALTY');
  const [category, setCategory] = useState<FiveSCategory>('SHINE');
  const [shift, setShift] = useState<ShiftCode>(initialShift);
  const [zoneAssignments, setZoneAssignments] = useState<ShiftAssignmentItem[]>([]);
  const [assigneeUsername, setAssigneeUsername] = useState('');
  const [counterPhoto, setCounterPhoto] = useState<UploadedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [remarks, setRemarks] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(createClientRequestId());

  useEffect(() => {
    fiveSApi
      .getAssignments(zone.code)
      .then((rows) => setZoneAssignments(rows))
      .catch(() => setZoneAssignments([]));
  }, [zone.code]);

  const uniqueAssignees = useMemo(() => {
    const byUser = new Map<string, { username: string; display_name: string; role: string }>();
    for (const row of zoneAssignments) {
      if (!row.active || row.role !== 'team_leader') continue;
      if (row.zone !== zone.code) continue;
      if (row.shift !== shift && row.shift !== 'ALL') continue;
      if (!byUser.has(row.username)) {
        byUser.set(row.username, {
          username: row.username,
          display_name: row.display_name,
          role: row.role,
        });
      }
    }
    return Array.from(byUser.values());
  }, [zoneAssignments, zone.code, shift]);

  useEffect(() => {
    if (assigneeUsername && !uniqueAssignees.some((a) => a.username === assigneeUsername)) {
      setAssigneeUsername('');
    }
  }, [assigneeUsername, uniqueAssignees]);

  const canSubmit = Boolean(counterPhoto) && remarks.trim().length >= 5 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!counterPhoto || remarks.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    try {
      const saved = await fiveSApi.submitGembaOverride({
        zone: zone.code,
        sub_line: latestAudit?.sub_line || zone.sub_lines[0]?.code,
        date: selectedDate,
        shift,
        outcome,
        ...(outcome === 'MISMATCH_PENALTY' ? { category } : {}),
        ...(outcome === 'MISMATCH_PENALTY' && assigneeUsername ? { assignee_username: assigneeUsername } : {}),
        counter_photo_id: counterPhoto.id,
        remarks: remarks.trim(),
        client_request_id: requestIdRef.current,
      });
      onNotify(
        saved.outcome === 'MISMATCH_PENALTY'
          ? `Gemba mismatch logged on ${zone.short_name}: -20 points & ticket ${saved.ticket_code}.`
          : `Gemba floor verification confirmed on ${zone.short_name}.`,
        saved.outcome === 'MISMATCH_PENALTY' ? 'alert' : 'success'
      );
      onClose();
      await onSaved();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to save Gemba override.';
      setError(msg);
      onNotify(msg, 'alert');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      title={`Gemba floor check — ${zone.name}`}
      subtitle="Verify shop-floor reality against today's latest audit"
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
        <div className="p-3.5 overflow-y-auto space-y-3">
          {error && (
            <div
              className="px-3 py-2 rounded border text-[11px] font-semibold"
              style={{
                backgroundColor: 'var(--status-danger-soft)',
                borderColor: 'var(--status-danger)',
                color: 'var(--status-danger)',
              }}
            >
              {error}
            </div>
          )}

          <div
            className="p-2.5 rounded border text-[11px]"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
          >
            {latestAudit ? (
              <span>
                Latest audit on {selectedDate}: <strong>{latestAudit.sub_line}</strong> · Shift {latestAudit.shift} ·{' '}
                {latestAudit.auditor_display_name} · Current score: <strong>{latestAudit.effective_score_pct}%</strong>
              </span>
            ) : (
              <span>No audit submitted yet on {selectedDate} for {zone.short_name}. Mismatch raises a 4-hour ticket.</span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              type="button"
              variant={outcome === 'MISMATCH_PENALTY' ? 'danger' : 'secondary'}
              className="min-h-[44px]"
              onClick={() => setOutcome('MISMATCH_PENALTY')}
            >
              <AlertTriangle className="w-4 h-4" /> Flag mismatch (-20 pts)
            </Button>
            <Button
              type="button"
              variant={outcome === 'CONFIRMED' ? 'success' : 'secondary'}
              className="min-h-[44px]"
              onClick={() => setOutcome('CONFIRMED')}
            >
              <CheckCircle2 className="w-4 h-4" /> Confirm floor verified (0 penalty)
            </Button>
          </div>

          <LiveCameraCapture
            zone={zone}
            shift={shift}
            auditorName={user.display_name}
            label={`Counter photo (${zone.short_name})`}
            kind="override"
            uploadedPhoto={counterPhoto}
            previewUrl={previewUrl}
            onUploaded={(p, url) => {
              setCounterPhoto(p);
              setPreviewUrl(url);
            }}
            compact
            onInspectPhoto={onInspectPhoto}
          />

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div>
              <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                Shift
              </label>
              <select
                value={shift}
                onChange={(e) => setShift(e.target.value as ShiftCode)}
                className="w-full min-h-[38px] px-2 text-[11px] field-input"
              >
                {allowedShifts.map((s) => (
                  <option key={s} value={s}>Shift {s}</option>
                ))}
              </select>
            </div>

            {outcome === 'MISMATCH_PENALTY' && (
              <>
                <div>
                  <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                    Flagged 5S category
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as FiveSCategory)}
                    className="w-full min-h-[38px] px-2 text-[11px] field-input"
                  >
                    <option value="CRITICAL_GATE">Critical gate</option>
                    <option value="SORT">1. Sort</option>
                    <option value="SET_IN_ORDER">2. Set in Order</option>
                    <option value="SHINE">3. Shine</option>
                    <option value="STANDARDIZE">4. Standardize</option>
                    <option value="SUSTAIN">5. Sustain</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                    Assign CAPA owner (optional)
                  </label>
                  <select
                    value={assigneeUsername}
                    onChange={(e) => setAssigneeUsername(e.target.value)}
                    className="w-full min-h-[38px] px-2 text-[11px] field-input"
                  >
                    <option value="">Default (Shift Team Leader)</option>
                    {uniqueAssignees.map((a) => (
                      <option key={a.username} value={a.username}>
                        {a.display_name} ({a.role})
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Gemba observation notes (minimum 5 characters)
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-2.5 py-2 text-[11px] field-input"
              placeholder="Describe floor verification findings..."
              required
            />
          </div>
        </div>

        <div
          className="px-4 py-2.5 border-t flex items-center justify-end gap-2"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            variant={outcome === 'MISMATCH_PENALTY' ? 'danger' : 'success'}
            disabled={!canSubmit}
          >
            {submitting
              ? 'Saving...'
              : outcome === 'MISMATCH_PENALTY'
                ? 'Deduct 20 pts & create ticket'
                : 'Confirm verification'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
