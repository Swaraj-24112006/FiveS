import React from 'react';
import { AlertOctagon, ShieldCheck } from 'lucide-react';
import { Button, Card } from '../../../ui';
import type { ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { LiveCameraCapture } from './LiveCameraCapture';

interface AuditCriticalGateProps {
  zone: ZoneItem;
  subLineCode: string;
  shift: ShiftCode;
  auditorName: string;
  gatePassed: boolean | null;
  criticalPhoto: UploadedPhoto | null;
  criticalPreview: string | null;
  criticalNote: string;
  onChangeGatePassed: (passed: boolean) => void;
  onUploadedPhoto: (photo: UploadedPhoto, previewUrl: string) => void;
  onChangeNote: (note: string) => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const AuditCriticalGate: React.FC<AuditCriticalGateProps> = ({
  zone,
  subLineCode,
  shift,
  auditorName,
  gatePassed,
  criticalPhoto,
  criticalPreview,
  criticalNote,
  onChangeGatePassed,
  onUploadedPhoto,
  onChangeNote,
  onInspectPhoto,
}) => {
  return (
    <Card title={`Step 2: ${zone.critical_gate_title} (2h TAT on fail)`}>
      <div className="p-3 space-y-2.5">
        <div className="text-[12px] font-semibold">{zone.critical_gate_question}</div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button
            type="button"
            variant={gatePassed === true ? 'success' : 'secondary'}
            className="min-h-[44px]"
            onClick={() => onChangeGatePassed(true)}
          >
            <ShieldCheck className="w-4 h-4" /> Yes, compliant (pass)
          </Button>
          <Button
            type="button"
            variant={gatePassed === false ? 'danger' : 'secondary'}
            className="min-h-[44px]"
            onClick={() => onChangeGatePassed(false)}
          >
            <AlertOctagon className="w-4 h-4" /> No, non-compliant (fail)
          </Button>
        </div>

        {gatePassed === false && (
          <div
            className="p-2.5 rounded border space-y-2.5"
            style={{ backgroundColor: 'var(--status-danger-soft)', borderColor: 'var(--status-danger)' }}
          >
            <LiveCameraCapture
              zone={zone}
              shift={shift}
              auditorName={auditorName}
              label={`Critical gate photo (${subLineCode})`}
              kind="critical"
              uploadedPhoto={criticalPhoto}
              previewUrl={criticalPreview}
              onUploaded={onUploadedPhoto}
              compact
              onInspectPhoto={onInspectPhoto}
            />
            <div>
              <label className="block text-[10.5px] font-semibold mb-1">
                Critical gate failure description (minimum 5 characters)
              </label>
              <input
                type="text"
                value={criticalNote}
                onChange={(e) => onChangeNote(e.target.value)}
                className="w-full min-h-[38px] px-2.5 text-[11px] field-input"
                placeholder="Describe critical failure..."
              />
            </div>
          </div>
        )}
      </div>
    </Card>
  );
};
