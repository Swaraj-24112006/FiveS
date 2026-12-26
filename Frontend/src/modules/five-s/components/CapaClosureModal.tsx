import React, { useState } from 'react';
import { CheckCircle2, Clock, Lock } from 'lucide-react';
import type { AuthUser } from '../../../lib/auth';
import { Button, Modal } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { CapaTicketItem, UploadedPhoto, ZoneItem } from '../types';
import { resolvePhotoObjectUrl } from '../hooks/usePhotoUrl';
import { LiveCameraCapture } from './LiveCameraCapture';

interface CapaClosureModalProps {
  user: AuthUser;
  ticket: CapaTicketItem;
  zone: ZoneItem;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'alert') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const CapaClosureModal: React.FC<CapaClosureModalProps> = ({
  user,
  ticket,
  zone,
  onClose,
  onSaved,
  onNotify,
  onInspectPhoto,
}) => {
  const [afterPhoto, setAfterPhoto] = useState<UploadedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [beforeUrl, setBeforeUrl] = useState<string | undefined>(undefined);
  const [closureNotes, setClosureNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  React.useEffect(() => {
    resolvePhotoObjectUrl(ticket.before_photo_id)
      .then((u) => setBeforeUrl(u))
      .catch(() => {});
  }, [ticket.before_photo_id]);

  const canSubmit = Boolean(afterPhoto) && closureNotes.trim().length >= 5 && !submitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!afterPhoto || closureNotes.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    try {
      await fiveSApi.submitTicketClosure(ticket.id, afterPhoto.id, closureNotes.trim());
      onNotify(`Closure proof submitted for ${ticket.code}.`, 'success');
      onClose();
      await onSaved();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to submit closure proof.';
      setError(msg);
      onNotify(msg, 'alert');
    } finally {
      setSubmitting(false);
    }
  };

  const isEscalated = ticket.status === 'ESCALATED_TO_MANAGER';

  return (
    <Modal
      title={`${isEscalated ? 'Manager escalated closure' : 'Team leader closure'} — ${ticket.code}`}
      subtitle={`${ticket.sub_line} · Shift ${ticket.shift} · ${ticket.category_label}`}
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
            className="p-2.5 rounded border flex flex-wrap items-center justify-between gap-3 text-[11px]"
            style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
          >
            <div className="flex-1 min-w-[200px]">
              <div className="font-bold">{ticket.description}</div>
              {ticket.escalation_reason && (
                <div className="text-[10.5px] font-semibold mt-0.5" style={{ color: 'var(--status-danger)' }}>
                  Escalation reason: {ticket.escalation_reason}
                </div>
              )}
            </div>
            <div className="text-right tabular-nums">
              <div className="text-[10px] inline-flex items-center gap-1" style={{ color: 'var(--text-muted)' }}>
                <Clock className="w-3 h-3" /> Elapsed / Target
              </div>
              <div className="font-bold">
                {ticket.tat.formatted_actual} / {ticket.tat.formatted_target}
              </div>
            </div>
          </div>

          <LiveCameraCapture
            zone={zone}
            shift={ticket.shift}
            auditorName={user.display_name}
            label={`After photo for ${ticket.code}`}
            kind="after"
            uploadedPhoto={afterPhoto}
            previewUrl={previewUrl}
            onUploaded={(p, url) => {
              setAfterPhoto(p);
              setPreviewUrl(url);
            }}
            customReferencePhotoUrl={beforeUrl}
            customReferenceTitle={`Original before photo (${ticket.initiator_display_name})`}
            customReferenceCaption={ticket.description}
            compact
            onInspectPhoto={onInspectPhoto}
          />

          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Work completed remarks (minimum 5 characters)
            </label>
            <input
              type="text"
              value={closureNotes}
              onChange={(e) => setClosureNotes(e.target.value)}
              className="w-full min-h-[38px] px-2.5 text-[11px] field-input"
              placeholder="Explain corrective action completed..."
              required
            />
          </div>
        </div>

        <div
          className="px-4 py-2.5 border-t flex flex-wrap items-center justify-between gap-2"
          style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
        >
          <div className="text-[10.5px] font-semibold">
            {canSubmit ? (
              <span className="inline-flex items-center gap-1" style={{ color: 'var(--status-success)' }}>
                <CheckCircle2 className="w-4 h-4" /> Ready to submit closure
              </span>
            ) : (
              <span className="inline-flex items-center gap-1" style={{ color: 'var(--status-warning)' }}>
                <Lock className="w-4 h-4" /> Upload live after photo and enter remarks
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <Button type="button" variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={!canSubmit}>
              {submitting ? 'Submitting...' : 'Submit after photo'}
            </Button>
          </div>
        </div>
      </form>
    </Modal>
  );
};
