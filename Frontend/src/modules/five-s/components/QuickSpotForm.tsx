import React, { useRef, useState } from 'react';
import { fiveSApi } from '../api/fiveSApi';
import { ApiError } from '../api/client';
import { Button, Card } from '../../../ui';
import type { FiveSCategory, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { createClientRequestId } from '../utils/assets';
import { LiveCameraCapture } from './LiveCameraCapture';

interface QuickSpotFormProps {
  zone: ZoneItem;
  subLineCode: string;
  shift: ShiftCode;
  auditorName: string;
  peopleError: string | null;
  onCreated: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'alert') => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const QuickSpotForm: React.FC<QuickSpotFormProps> = ({
  zone,
  subLineCode,
  shift,
  auditorName,
  peopleError,
  onCreated,
  onNotify,
  onInspectPhoto,
}) => {
  const [category, setCategory] = useState<FiveSCategory>('SHINE');
  const [photo, setPhoto] = useState<UploadedPhoto | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [targetHours, setTargetHours] = useState(4);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(createClientRequestId());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photo || description.trim().length < 5) return;
    setSubmitting(true);
    setError(null);
    try {
      const created = await fiveSApi.createQuickTicket({
        zone: zone.code,
        sub_line: subLineCode,
        shift,
        category,
        before_photo_id: photo.id,
        description: description.trim(),
        target_tat_hours: targetHours,
        client_request_id: requestIdRef.current,
      });
      requestIdRef.current = createClientRequestId();
      setPhoto(null);
      setPreviewUrl(null);
      setDescription('');
      onNotify(`Quick ticket ${created.code} created for ${subLineCode}.`, 'success');
      await onCreated();
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : 'Unable to create quick ticket.';
      setError(msg);
      onNotify(msg, 'alert');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Card title={`Quick random spot ticket (${subLineCode} · Shift ${shift})`}>
      <form onSubmit={handleSubmit} className="p-3 space-y-3">
        {(error || peopleError) && (
          <div
            className="px-3 py-2 rounded border text-[11px] font-semibold"
            style={{
              backgroundColor: 'var(--status-danger-soft)',
              borderColor: 'var(--status-danger)',
              color: 'var(--status-danger)',
            }}
          >
            {error || peopleError}
          </div>
        )}

        <LiveCameraCapture
          zone={zone}
          shift={shift}
          auditorName={auditorName}
          label={`Before photo: quick spot (${subLineCode})`}
          kind="before"
          uploadedPhoto={photo}
          previewUrl={previewUrl}
          onUploaded={(uploaded, url) => {
            setPhoto(uploaded);
            setPreviewUrl(url);
          }}
          compact
          onInspectPhoto={onInspectPhoto}
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              5S / Safety category
            </label>
            <select
              value={category}
              onChange={(e) => {
                const next = e.target.value as FiveSCategory;
                setCategory(next);
                setTargetHours(next === 'CRITICAL_GATE' ? 2 : 4);
              }}
              className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
            >
              <option value="CRITICAL_GATE">Critical gate (2h)</option>
              <option value="SORT">1. Sort</option>
              <option value="SET_IN_ORDER">2. Set in Order</option>
              <option value="SHINE">3. Shine</option>
              <option value="STANDARDIZE">4. Standardize</option>
              <option value="SUSTAIN">5. Sustain</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Target TAT (hours)
            </label>
            <select
              value={targetHours}
              onChange={(e) => setTargetHours(Number(e.target.value))}
              className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
            >
              <option value={2}>2 hours</option>
              <option value={4}>4 hours</option>
              <option value={8}>8 hours</option>
            </select>
          </div>

          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Description (minimum 5 characters)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full min-h-[38px] px-2.5 text-[11px] field-input"
              placeholder="Describe issue observed..."
              required
            />
          </div>
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={submitting || Boolean(peopleError) || !photo || description.trim().length < 5}>
            {submitting ? 'Submitting...' : 'Submit quick ticket'}
          </Button>
        </div>
      </form>
    </Card>
  );
};
