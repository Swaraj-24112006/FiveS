import React, { useEffect, useMemo, useState } from 'react';
import { CalendarClock, CheckCircle2, ClipboardCheck, Plus } from 'lucide-react';
import type { AuthUser } from '../../../lib/auth';
import { Button, Card } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { OccurrenceItem, ScheduleItem, ShiftAssignmentItem, ShiftCode, ZoneCode, ZoneItem } from '../types';
import { getTodayIstDateStr } from '../utils/assets';
import { StatusBadge } from './StatusBadge';

interface PlannedScheduleViewProps {
  user: AuthUser;
  zones: ZoneItem[];
  schedules: ScheduleItem[];
  occurrences: OccurrenceItem[];
  myDueOccurrences: OccurrenceItem[];
  onStartPlannedAudit: (occ: OccurrenceItem) => void;
  onRefresh: () => Promise<void>;
  onNotify: (message: string, tone?: 'success' | 'alert') => void;
}

function getEligibleAuditors(
  assignments: ShiftAssignmentItem[],
  zone: ZoneCode,
  subLine: string,
  frequency: 'Shift-Wise' | 'Daily' | 'Weekly' | 'Bi-Weekly',
  shift: ShiftCode | 'ALL'
) {
  const neededShifts: ShiftCode[] =
    frequency === 'Shift-Wise' || shift === 'ALL' ? ['A', 'B', 'C'] : [shift];
  const byUser = new Map<string, { username: string; display_name: string; covered: Set<ShiftCode> }>();

  for (const row of assignments) {
    if (!row.active || row.role !== 'auditor') continue;
    if (row.zone !== null && row.zone !== zone) continue;
    if (row.sub_line !== null && row.sub_line !== subLine) continue;

    const entry = byUser.get(row.username) || {
      username: row.username,
      display_name: row.display_name,
      covered: new Set<ShiftCode>(),
    };
    if (row.shift === 'ALL') {
      entry.covered.add('A');
      entry.covered.add('B');
      entry.covered.add('C');
    } else {
      entry.covered.add(row.shift);
    }
    byUser.set(row.username, entry);
  }

  return Array.from(byUser.values())
    .filter((entry) => neededShifts.every((sh) => entry.covered.has(sh)))
    .sort((a, b) => a.display_name.localeCompare(b.display_name));
}

export const PlannedScheduleView: React.FC<PlannedScheduleViewProps> = ({
  user,
  zones,
  schedules,
  occurrences,
  myDueOccurrences,
  onStartPlannedAudit,
  onRefresh,
  onNotify,
}) => {
  const isCoordinator = user.five_s_role === 'coordinator';
  const isAuditor = user.five_s_role === 'auditor';
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [onlyMine, setOnlyMine] = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [reassignRow, setReassignRow] = useState<{ id: number; username: string } | null>(null);

  const [newZone, setNewZone] = useState<ZoneCode>(zones[0]?.code || 'MF1');
  const [newSubLine, setNewSubLine] = useState<string>(zones[0]?.sub_lines[0]?.code || '');
  const [assignments, setAssignments] = useState<ShiftAssignmentItem[]>([]);
  const [newAuditorUsername, setNewAuditorUsername] = useState('');
  const [newFreq, setNewFreq] = useState<'Shift-Wise' | 'Daily' | 'Weekly' | 'Bi-Weekly'>('Daily');
  const [newShift, setNewShift] = useState<ShiftCode>('A');
  const [newDueTime, setNewDueTime] = useState('08:00');
  const [startDate, setStartDate] = useState(getTodayIstDateStr());
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isCoordinator) return;
    fiveSApi
      .getAssignments()
      .then((rows) => setAssignments(rows))
      .catch(() => setAssignments([]));
  }, [isCoordinator, showAddForm]);

  const eligibleAuditors = useMemo(
    () => getEligibleAuditors(assignments, newZone, newSubLine, newFreq, newShift),
    [assignments, newZone, newSubLine, newFreq, newShift]
  );

  useEffect(() => {
    if (eligibleAuditors.length === 0) {
      setNewAuditorUsername('');
      return;
    }
    if (!eligibleAuditors.some((a) => a.username === newAuditorUsername)) {
      setNewAuditorUsername(eligibleAuditors[0].username);
    }
  }, [eligibleAuditors, newAuditorUsername]);

  const filteredOccurrences = useMemo(() => {
    return occurrences
      .filter((o) => (zoneFilter === 'ALL' ? true : o.zone === zoneFilter))
      .filter((o) => (!onlyMine ? true : o.auditor_username === user.username));
  }, [occurrences, zoneFilter, onlyMine, user.username]);

  const handleZoneChange = (zCode: ZoneCode) => {
    setNewZone(zCode);
    const z = zones.find((item) => item.code === zCode);
    setNewSubLine(z?.sub_lines[0]?.code || '');
  };

  const handleCreateSchedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAuditorUsername) return;
    setSaving(true);
    try {
      await fiveSApi.createSchedule({
        sub_line: newSubLine,
        auditor_username: newAuditorUsername,
        frequency: newFreq,
        shift: newFreq === 'Shift-Wise' ? 'ALL' : newShift,
        due_time: newDueTime,
        start_date: startDate,
        active: true,
      });
      setShowAddForm(false);
      onNotify('Audit schedule created and occurrences generated.', 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to create schedule.', 'alert');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleSchedule = async (sched: ScheduleItem) => {
    try {
      await fiveSApi.updateSchedule(sched.id, { active: !sched.active });
      onNotify(`Schedule ${sched.code} ${sched.active ? 'deactivated' : 'activated'}.`, 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to update schedule.', 'alert');
    }
  };

  const handleSaveReassign = async (sched: ScheduleItem, nextUsername: string) => {
    if (!nextUsername) return;
    try {
      await fiveSApi.updateSchedule(sched.id, { auditor_username: nextUsername });
      setReassignRow(null);
      onNotify(`Reassigned ${sched.code} to ${nextUsername}.`, 'success');
      await onRefresh();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to reassign schedule.', 'alert');
    }
  };

  const overdueCount = occurrences.filter((o) => o.status === 'OVERDUE').length;
  const dueTodayCount = occurrences.filter((o) => o.status === 'DUE_TODAY').length;
  const completedCount = occurrences.filter((o) => o.status === 'COMPLETED').length;

  return (
    <div className="space-y-3 pb-16 sm:pb-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
        <Card className="p-2.5" style={{ borderTop: '3px solid var(--accent-primary)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>My due / overdue</div>
          <div className="text-[20px] font-bold tabular-nums mt-0.5">{myDueOccurrences.length}</div>
        </Card>
        <Card className="p-2.5" style={{ borderTop: '3px solid var(--status-success)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Completed occurrences</div>
          <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--status-success)' }}>
            {completedCount}
          </div>
        </Card>
        <Card className="p-2.5" style={{ borderTop: '3px solid var(--status-warning)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Due today</div>
          <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--status-warning)' }}>
            {dueTodayCount}
          </div>
        </Card>
        <Card className="p-2.5" style={{ borderTop: '3px solid var(--status-danger)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Overdue occurrences</div>
          <div className="text-[20px] font-bold tabular-nums mt-0.5" style={{ color: overdueCount > 0 ? 'var(--status-danger)' : 'var(--status-success)' }}>
            {overdueCount}
          </div>
        </Card>
      </div>

      <Card
        title="Scheduled audit occurrences"
        actions={
          <div className="flex flex-wrap items-center gap-1.5">
            <Button
              type="button"
              size="sm"
              variant={onlyMine ? 'primary' : 'secondary'}
              onClick={() => setOnlyMine((v) => !v)}
            >
              Assigned to me ({occurrences.filter((o) => o.auditor_username === user.username).length})
            </Button>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="h-[28px] px-2 text-[11px] font-semibold field-input"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>
                  {z.code}
                </option>
              ))}
            </select>
            {isCoordinator && (
              <Button type="button" size="sm" onClick={() => setShowAddForm((v) => !v)}>
                <Plus className="w-3.5 h-3.5" /> New schedule
              </Button>
            )}
          </div>
        }
      >
        {showAddForm && isCoordinator && (
          <form
            onSubmit={handleCreateSchedule}
            className="p-3 border-b grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-7 gap-2 items-end"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <label className="block text-[10px] font-semibold mb-1">Zone</label>
              <select
                value={newZone}
                onChange={(e) => handleZoneChange(e.target.value as ZoneCode)}
                className="w-full h-[34px] px-2 text-[11px] field-input"
              >
                {zones.map((z) => (
                  <option key={z.code} value={z.code}>
                    {z.code}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Sub-line</label>
              <select
                value={newSubLine}
                onChange={(e) => setNewSubLine(e.target.value)}
                className="w-full h-[34px] px-2 text-[11px] field-input"
              >
                {(zones.find((z) => z.code === newZone)?.sub_lines || []).map((sl) => (
                  <option key={sl.code} value={sl.code}>
                    {sl.code}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className="block text-[10px] font-semibold mb-1">Assigned auditor (active assignment)</label>
              <select
                value={newAuditorUsername}
                onChange={(e) => setNewAuditorUsername(e.target.value)}
                className="w-full h-[34px] px-2 text-[11px] field-input"
                required
              >
                {eligibleAuditors.length === 0 ? (
                  <option value="">No active auditor covers this zone/shift</option>
                ) : (
                  eligibleAuditors.map((aud) => (
                    <option key={aud.username} value={aud.username}>
                      {aud.display_name} ({aud.username})
                    </option>
                  ))
                )}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Frequency</label>
              <select
                value={newFreq}
                onChange={(e) => setNewFreq(e.target.value as typeof newFreq)}
                className="w-full h-[34px] px-2 text-[11px] field-input"
              >
                <option value="Shift-Wise">Shift-Wise</option>
                <option value="Daily">Daily</option>
                <option value="Weekly">Weekly</option>
                <option value="Bi-Weekly">Bi-Weekly</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Start / Shift / Time</label>
              <div className="flex gap-1">
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-28 h-[34px] px-1 text-[10.5px] field-input"
                />
                {newFreq !== 'Shift-Wise' && (
                  <select
                    value={newShift}
                    onChange={(e) => setNewShift(e.target.value as ShiftCode)}
                    className="w-16 h-[34px] px-1 text-[10.5px] field-input"
                  >
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="C">C</option>
                  </select>
                )}
                <input
                  type="time"
                  value={newDueTime}
                  onChange={(e) => setNewDueTime(e.target.value)}
                  className="w-20 h-[34px] px-1 text-[10.5px] field-input"
                />
              </div>
            </div>
            <Button type="submit" variant="success" disabled={saving || !newAuditorUsername} className="h-[34px]">
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </form>
        )}

        <div className="overflow-x-auto max-h-[380px]">
          <table className="data-table">
            <thead>
              <tr>
                <th>Schedule</th>
                <th>Sub-line</th>
                <th>Auditor</th>
                <th>Frequency</th>
                <th>Due date & shift</th>
                <th>Status</th>
                <th className="text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredOccurrences.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6" style={{ color: 'var(--text-muted)' }}>
                    No schedule occurrences found.
                  </td>
                </tr>
              ) : (
                filteredOccurrences.map((occ) => (
                  <tr key={occ.id}>
                    <td className="font-bold tabular-nums">{occ.schedule_code}</td>
                    <td>{occ.sub_line} ({occ.zone})</td>
                    <td>{occ.auditor_display_name}</td>
                    <td>{occ.frequency}</td>
                    <td className="tabular-nums">
                      {occ.due_date} · Shift {occ.shift} · {occ.due_time.slice(0, 5)}
                    </td>
                    <td><StatusBadge status={occ.status} /></td>
                    <td className="text-right">
                      {occ.status === 'COMPLETED' ? (
                        <span className="inline-flex items-center gap-1 text-[10.5px] font-semibold" style={{ color: 'var(--status-success)' }}>
                          <CheckCircle2 className="w-3.5 h-3.5" /> Done
                        </span>
                      ) : isAuditor && occ.auditor_username === user.username ? (
                        <Button
                          type="button"
                          size="sm"
                          disabled={occ.status === 'UPCOMING'}
                          onClick={() => onStartPlannedAudit(occ)}
                        >
                          <ClipboardCheck className="w-3.5 h-3.5" />
                          {occ.status === 'UPCOMING' ? `Scheduled (${occ.due_date})` : 'Start planned audit'}
                        </Button>
                      ) : (
                        <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Assigned to {occ.auditor_username}</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={`Repeating audit schedules (${schedules.length})`}>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Code</th>
                <th>Zone / Sub-line</th>
                <th>Auditor</th>
                <th>Frequency</th>
                <th>Shift / Due</th>
                <th className="text-right">MTD completed</th>
                <th>Active</th>
                {isCoordinator && <th className="text-right">Manage</th>}
              </tr>
            </thead>
            <tbody>
              {schedules.map((s) => {
                const rowEligible = isCoordinator
                  ? getEligibleAuditors(assignments, s.zone, s.sub_line, s.frequency, s.shift)
                  : [];
                const isEditingThis = reassignRow?.id === s.id;
                return (
                  <tr key={s.id}>
                    <td className="font-bold tabular-nums">{s.code}</td>
                    <td>{s.sub_line} ({s.zone})</td>
                    <td>
                      {isEditingThis ? (
                        <div className="inline-flex items-center gap-1">
                          <select
                            value={reassignRow.username}
                            onChange={(e) => setReassignRow({ id: s.id, username: e.target.value })}
                            className="h-[28px] px-1.5 text-[10.5px] field-input"
                          >
                            {rowEligible.length === 0 ? (
                              <option value="">No valid auditor</option>
                            ) : (
                              rowEligible.map((aud) => (
                                <option key={aud.username} value={aud.username}>
                                  {aud.display_name} ({aud.username})
                                </option>
                              ))
                            )}
                          </select>
                          <Button
                            type="button"
                            size="sm"
                            variant="success"
                            disabled={!reassignRow.username}
                            onClick={() => handleSaveReassign(s, reassignRow.username)}
                          >
                            Save
                          </Button>
                          <Button type="button" size="sm" variant="secondary" onClick={() => setReassignRow(null)}>
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        s.auditor_display_name
                      )}
                    </td>
                    <td>{s.frequency}</td>
                    <td className="tabular-nums">Shift {s.shift} · {s.due_time.slice(0, 5)}</td>
                    <td className="text-right tabular-nums">
                      {s.completed_count_this_month} / {s.planned_count_this_month}
                    </td>
                    <td>{s.active ? 'Active' : 'Inactive'}</td>
                    {isCoordinator && (
                      <td className="text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Button
                            type="button"
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              setReassignRow({
                                id: s.id,
                                username:
                                  rowEligible.find((a) => a.username === s.auditor_username)?.username ||
                                  rowEligible[0]?.username ||
                                  '',
                              })
                            }
                          >
                            Reassign
                          </Button>
                          <Button type="button" size="sm" variant="secondary" onClick={() => handleToggleSchedule(s)}>
                            <CalendarClock className="w-3.5 h-3.5" />
                            {s.active ? 'Deactivate' : 'Activate'}
                          </Button>
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
