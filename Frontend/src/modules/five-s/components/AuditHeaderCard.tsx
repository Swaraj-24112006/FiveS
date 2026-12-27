import React from 'react';
import { ClipboardCheck, Zap } from 'lucide-react';
import type { AuthUser } from '../../../lib/auth';
import { Button, Card } from '../../../ui';
import type {
  AuditTiming,
  AuditType,
  OccurrenceItem,
  ResolvedPeople,
  ShiftCode,
  ZoneCode,
  ZoneItem,
} from '../types';

interface AuditHeaderCardProps {
  user: AuthUser;
  zones: ZoneItem[];
  zone: ZoneItem;
  entryMode: 'FULL_AUDIT' | 'QUICK_SPOT';
  auditType: AuditType;
  canSubmitPlanned: boolean;
  selectedOccId: number | '';
  myDueOccurrences: OccurrenceItem[];
  zoneCode: ZoneCode;
  subLineCode: string;
  shift: ShiftCode;
  allowedShifts?: ShiftCode[];
  timing: AuditTiming;
  people: ResolvedPeople | null;
  peopleError: string | null;
  onChangeEntryMode: (mode: 'FULL_AUDIT' | 'QUICK_SPOT') => void;
  onChangeAuditType: (t: AuditType) => void;
  onSelectOccurrence: (idStr: string) => void;
  onChangeZone: (code: ZoneCode) => void;
  onChangeSubLine: (code: string) => void;
  onChangeShift: (shift: ShiftCode) => void;
  onChangeTiming: (timing: AuditTiming) => void;
}

export const AuditHeaderCard: React.FC<AuditHeaderCardProps> = ({
  user,
  zones,
  zone,
  entryMode,
  auditType,
  canSubmitPlanned,
  selectedOccId,
  myDueOccurrences,
  zoneCode,
  subLineCode,
  shift,
  allowedShifts = ['A', 'B', 'C'],
  timing,
  people,
  peopleError,
  onChangeEntryMode,
  onChangeAuditType,
  onSelectOccurrence,
  onChangeZone,
  onChangeSubLine,
  onChangeShift,
  onChangeTiming,
}) => {
  return (
    <Card
      title="5S Audit & quick spot submission"
      actions={
        <div className="flex items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            variant={entryMode === 'FULL_AUDIT' ? 'primary' : 'secondary'}
            onClick={() => onChangeEntryMode('FULL_AUDIT')}
          >
            <ClipboardCheck className="w-3.5 h-3.5" /> Full 11-question audit
          </Button>
          <Button
            type="button"
            size="sm"
            variant={entryMode === 'QUICK_SPOT' ? 'primary' : 'secondary'}
            onClick={() => onChangeEntryMode('QUICK_SPOT')}
          >
            <Zap className="w-3.5 h-3.5" /> Quick random ticket
          </Button>
        </div>
      }
    >
      <div className="p-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {entryMode === 'FULL_AUDIT' && (
          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Audit type
            </label>
            <div className="grid grid-cols-2 gap-1">
              <Button
                type="button"
                size="sm"
                disabled={!canSubmitPlanned}
                variant={auditType === 'PLANNED' ? 'primary' : 'secondary'}
                onClick={() => onChangeAuditType('PLANNED')}
              >
                Planned
              </Button>
              <Button
                type="button"
                size="sm"
                variant={auditType === 'RANDOM' ? 'primary' : 'secondary'}
                onClick={() => onChangeAuditType('RANDOM')}
              >
                Random
              </Button>
            </div>
          </div>
        )}

        <div>
          <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
            Zone
          </label>
          <select
            value={zoneCode}
            onChange={(e) => onChangeZone(e.target.value as ZoneCode)}
            disabled={auditType === 'PLANNED' && Boolean(selectedOccId)}
            className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
          >
            {zones.map((z) => (
              <option key={z.code} value={z.code}>
                {z.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
            Sub-line
          </label>
          <select
            value={subLineCode}
            onChange={(e) => onChangeSubLine(e.target.value)}
            disabled={auditType === 'PLANNED' && Boolean(selectedOccId)}
            className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
          >
            {zone.sub_lines.map((sl) => (
              <option key={sl.code} value={sl.code}>
                {sl.code} — {sl.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
            Shift
          </label>
          <select
            value={shift}
            onChange={(e) => onChangeShift(e.target.value as ShiftCode)}
            disabled={auditType === 'PLANNED' && Boolean(selectedOccId)}
            className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
          >
            <option value="A" disabled={!allowedShifts.includes('A')}>Shift A (06:00-14:30)</option>
            <option value="B" disabled={!allowedShifts.includes('B')}>Shift B (14:30-22:30)</option>
            <option value="C" disabled={!allowedShifts.includes('C')}>Shift C (22:30-06:00)</option>
          </select>
        </div>

        {entryMode === 'FULL_AUDIT' && (
          <div>
            <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
              Timing
            </label>
            <select
              value={timing}
              onChange={(e) => onChangeTiming(e.target.value as AuditTiming)}
              className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
            >
              <option value="Shift-Start">Shift-Start</option>
              <option value="Shift-End">Shift-End</option>
              <option value="Mid-Shift Spot">Mid-Shift Spot</option>
            </select>
          </div>
        )}
      </div>

      {entryMode === 'FULL_AUDIT' && auditType === 'PLANNED' && (
        <div className="px-3 pb-3">
          <label className="block text-[10.5px] font-semibold mb-1" style={{ color: 'var(--text-muted)' }}>
            Assigned due occurrence
          </label>
          <select
            value={selectedOccId}
            onChange={(e) => onSelectOccurrence(e.target.value)}
            className="w-full min-h-[38px] px-2 text-[11px] font-semibold field-input"
          >
            <option value="">Select an open scheduled occurrence...</option>
            {myDueOccurrences.map((occ) => (
              <option key={occ.id} value={occ.id} disabled={occ.status === 'UPCOMING'}>
                {occ.schedule_code} · {occ.sub_line} · Shift {occ.shift} · {occ.due_date} ({occ.status})
              </option>
            ))}
          </select>
        </div>
      )}

      <div
        className="mx-3 mb-3 px-3 py-2 rounded border text-[11px]"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        {people ? (
          <div className="flex flex-wrap items-center gap-1.5 font-semibold">
            <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--accent-soft)', color: 'var(--accent-primary)' }}>
              1. {entryMode === 'FULL_AUDIT' && auditType === 'PLANNED' ? 'Auditor' : 'Initiator'}: {user.display_name}
            </span>
            <span>→</span>
            <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--status-warning-soft)', color: 'var(--status-warning)' }}>
              2. MF Sh-{shift} TL: {people.team_leader.display_name}
            </span>
            <span>→</span>
            <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--status-success-soft)', color: 'var(--status-success)' }}>
              3. Shift {shift} Verifier: {people.shift_supervisor.display_name}
            </span>
            <span>→</span>
            <span className="px-1.5 py-0.5 rounded" style={{ backgroundColor: 'var(--status-danger-soft)', color: 'var(--status-danger)' }}>
              4. Escalation: {people.mf_manager.display_name} &amp; {people.coordinator.display_name}
            </span>
          </div>
        ) : (
          <span style={{ color: 'var(--status-danger)' }}>{peopleError || 'Resolving zone owners...'}</span>
        )}
      </div>
    </Card>
  );
};
