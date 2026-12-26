import React from 'react';
import { Camera } from 'lucide-react';
import type { ChecklistQuestion, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { LiveCameraCapture } from './LiveCameraCapture';

export interface QuestionDraft {
  score: number | null;
  uploadedPhoto: UploadedPhoto | null;
  previewUrl: string | null;
  note: string;
}

interface AuditChecklistTableProps {
  zone: ZoneItem;
  subLineCode: string;
  shift: ShiftCode;
  auditorName: string;
  questions: ChecklistQuestion[];
  drafts: Record<number, QuestionDraft>;
  onUpdateDraft: (questionId: number, patch: Partial<QuestionDraft>) => void;
  onInspectPhoto: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const AuditChecklistTable: React.FC<AuditChecklistTableProps> = ({
  zone,
  subLineCode,
  shift,
  auditorName,
  questions,
  drafts,
  onUpdateDraft,
  onInspectPhoto,
}) => {
  return (
    <div className="overflow-x-auto">
      <table className="data-table">
        <thead>
          <tr>
            <th className="w-28">Question</th>
            <th>Checkpoint & options (1 = poor, 5 = standard)</th>
            <th className="w-56 text-center">Score (1-5)</th>
            <th className="w-36 text-center">Evidence</th>
          </tr>
        </thead>
        <tbody>
          {questions.map((q) => {
            const draft = drafts[q.id] || {
              score: null,
              uploadedPhoto: null,
              previewUrl: null,
              note: '',
            };
            const needsEvidence = draft.score !== null && draft.score <= 3;

            return (
              <React.Fragment key={q.id}>
                <tr
                  style={{
                    backgroundColor: needsEvidence ? 'var(--status-warning-soft)' : undefined,
                  }}
                >
                  <td className="font-bold whitespace-nowrap">
                    <div>{q.code}</div>
                    <div className="text-[10px] font-normal" style={{ color: 'var(--text-muted)' }}>
                      {q.pillar.replace(/_/g, ' ')}
                    </div>
                  </td>
                  <td>
                    <div className="font-semibold text-[11.5px] mb-1">{q.text}</div>
                    <div className="space-y-0.5 text-[10.5px]" style={{ color: 'var(--text-muted)' }}>
                      {q.options.map((opt) => (
                        <div
                          key={opt.score}
                          style={{
                            color: draft.score === opt.score ? 'var(--text-primary)' : undefined,
                            fontWeight: draft.score === opt.score ? 700 : 400,
                          }}
                        >
                          {opt.score}. {opt.label}
                        </div>
                      ))}
                    </div>
                  </td>
                  <td>
                    <div className="grid grid-cols-5 gap-1">
                      {[1, 2, 3, 4, 5].map((val) => {
                        const active = draft.score === val;
                        const activeBg =
                          val >= 4
                            ? 'var(--status-success)'
                            : val === 3
                              ? 'var(--status-warning)'
                              : 'var(--status-danger)';
                        return (
                          <button
                            key={val}
                            type="button"
                            onClick={() => onUpdateDraft(q.id, { score: val })}
                            className="min-h-[38px] rounded font-bold text-[12.5px] tabular-nums border cursor-pointer"
                            style={{
                              backgroundColor: active ? activeBg : 'var(--bg-input)',
                              borderColor: active ? activeBg : 'var(--border-subtle)',
                              color: active ? 'var(--text-on-accent)' : 'var(--text-primary)',
                            }}
                          >
                            {val}
                          </button>
                        );
                      })}
                    </div>
                  </td>
                  <td className="text-center font-semibold text-[10.5px]">
                    {draft.score === null ? (
                      <span style={{ color: 'var(--text-muted)' }}>Pending</span>
                    ) : !needsEvidence ? (
                      <span style={{ color: 'var(--status-success)' }}>OK (4-5)</span>
                    ) : draft.uploadedPhoto ? (
                      <span style={{ color: 'var(--status-success)' }}>Before uploaded</span>
                    ) : (
                      <span style={{ color: 'var(--status-danger)' }}>Photo required</span>
                    )}
                  </td>
                </tr>

                {needsEvidence && (
                  <tr>
                    <td colSpan={4} style={{ backgroundColor: 'var(--bg-subtle)' }}>
                      <div className="p-2 space-y-2.5">
                        <div
                          className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold"
                          style={{ color: 'var(--status-warning)' }}
                        >
                          <span className="inline-flex items-center gap-1">
                            <Camera className="w-3.5 h-3.5" />
                            Score {draft.score}/5 requires a live before photo and description ({draft.score <= 2 ? '4h' : '8h'} TAT target)
                          </span>
                        </div>

                        <LiveCameraCapture
                          zone={zone}
                          shift={shift}
                          auditorName={auditorName}
                          label={`Before photo: ${subLineCode} ${q.code} (${draft.score}/5)`}
                          kind="before"
                          uploadedPhoto={draft.uploadedPhoto}
                          previewUrl={draft.previewUrl}
                          onUploaded={(photo, previewUrl) =>
                            onUpdateDraft(q.id, { uploadedPhoto: photo, previewUrl })
                          }
                          compact
                          onInspectPhoto={onInspectPhoto}
                        />

                        <div>
                          <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
                            Problem description (minimum 5 characters)
                          </label>
                          <input
                            type="text"
                            value={draft.note}
                            onChange={(e) => onUpdateDraft(q.id, { note: e.target.value })}
                            className="w-full min-h-[38px] px-2.5 text-[11px] field-input"
                            placeholder={`Describe ${q.code} non-compliance...`}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
