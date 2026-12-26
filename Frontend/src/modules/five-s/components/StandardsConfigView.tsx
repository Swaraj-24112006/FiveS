import React, { useEffect, useState } from 'react';
import { Eye, Plus, Save, ShieldCheck } from 'lucide-react';
import type { AuthUser } from '../../../lib/auth';
import { Button, Card } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { ChecklistQuestion, ShiftAssignmentItem, ShiftCode, ZoneCode, ZoneItem } from '../types';
import { GOLDEN_PHOTOS_BY_ZONE } from '../utils/assets';

interface StandardsConfigViewProps {
  user: AuthUser;
  zones: ZoneItem[];
  onNotify: (message: string, tone?: 'success' | 'alert') => void;
  onInspectPhoto: (opts: { src?: string; title: string; subtitle?: string }) => void;
}

export const StandardsConfigView: React.FC<StandardsConfigViewProps> = ({
  user,
  zones,
  onNotify,
  onInspectPhoto,
}) => {
  const isCoordinator = user.five_s_role === 'coordinator';
  const [selectedZone, setSelectedZone] = useState<ZoneCode | 'GLOBAL'>(zones[0]?.code || 'MF1');
  const [questions, setQuestions] = useState<ChecklistQuestion[]>([]);
  const [assignments, setAssignments] = useState<ShiftAssignmentItem[]>([]);
  const [editingText, setEditingText] = useState<Record<number, string>>({});

  const [newRole, setNewRole] = useState('team_leader');
  const [newShift, setNewShift] = useState<ShiftCode | 'ALL'>('A');
  const [newZoneAssign, setNewZoneAssign] = useState<ZoneCode | ''>('MF1');
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');

  const loadConfig = async () => {
    try {
      const [qRes, aRes] = await Promise.all([
        fiveSApi.getChecklist(selectedZone),
        fiveSApi.getAssignments(),
      ]);
      setQuestions(qRes);
      setAssignments(aRes);
      const map: Record<number, string> = {};
      for (const q of qRes) map[q.id] = q.text;
      setEditingText(map);
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to load configuration.', 'alert');
    }
  };

  useEffect(() => {
    loadConfig();
  }, [selectedZone]);

  const handleSaveQuestion = async (q: ChecklistQuestion) => {
    const nextText = (editingText[q.id] ?? q.text).trim();
    if (nextText.length < 3) {
      onNotify('Question text must be at least 3 characters.', 'alert');
      return;
    }
    try {
      if (selectedZone !== 'GLOBAL' && q.zone === null) {
        if (nextText === q.text.trim()) {
          onNotify(`Edit ${q.code} wording to create a ${selectedZone}-specific override.`, 'alert');
          return;
        }
        await fiveSApi.createQuestion({
          code: q.code,
          pillar: q.pillar,
          text: nextText,
          order: q.order,
          active: q.active,
          zone: selectedZone,
          options: q.options.map((o) => ({ score: o.score, label: o.label })),
        });
        onNotify(`Created ${selectedZone} override for ${q.code}.`, 'success');
      } else {
        await fiveSApi.updateQuestion(q.id, { text: nextText });
        onNotify(`Saved ${q.code}${q.zone ? ` (${q.zone})` : ' (Global)'}.`, 'success');
      }
      await loadConfig();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to save question.', 'alert');
    }
  };

  const handleAddAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await fiveSApi.createAssignment({
        zone: newZoneAssign || null,
        sub_line: null,
        shift: newShift,
        role: newRole,
        user_id: null,
        username: newUsername.trim(),
        display_name: newDisplayName.trim() || newUsername.trim(),
        active: true,
      });
      setNewUsername('');
      setNewDisplayName('');
      onNotify('Shift assignment saved.', 'success');
      await loadConfig();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to create assignment.', 'alert');
    }
  };

  const handleToggleAssignment = async (item: ShiftAssignmentItem) => {
    try {
      await fiveSApi.updateAssignment(item.id, { active: !item.active });
      await loadConfig();
    } catch (err) {
      onNotify(err instanceof ApiError ? err.message : 'Unable to update assignment.', 'alert');
    }
  };

  return (
    <div className="space-y-3 pb-16 sm:pb-4">
      <Card
        title="Golden standard visuals"
        actions={<ShieldCheck className="w-4 h-4" style={{ color: 'var(--accent-info)' }} />}
      >
        <div className="p-2.5 grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-2.5">
          {zones.map((zone) => {
            const src = GOLDEN_PHOTOS_BY_ZONE[zone.code];
            return (
              <div
                key={zone.code}
                className="rounded-md border overflow-hidden flex flex-col"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
              >
                <div
                  className="aspect-[4/3] w-full bg-slate-950 relative cursor-pointer"
                  onClick={() =>
                    onInspectPhoto({ src, title: `${zone.name} golden standard`, subtitle: zone.golden_standard_caption })
                  }
                >
                  <img src={src} alt={zone.name} className="w-full h-full object-cover" />
                  <div
                    className="absolute bottom-0 inset-x-0 px-2.5 py-1 flex items-center justify-between text-[10px] font-semibold"
                    style={{ backgroundColor: 'var(--backdrop-overlay)', color: 'var(--text-on-accent)' }}
                  >
                    <span>{zone.short_name} standard</span>
                    <Eye className="w-3.5 h-3.5" />
                  </div>
                </div>
                <div className="p-2.5 space-y-1 flex-1">
                  <div className="text-[11.5px] font-bold">{zone.name}</div>
                  <div className="text-[10px]" style={{ color: 'var(--accent-info)' }}>{zone.lines_summary}</div>
                  {zone.golden_standard_cues.map((cue, idx) => (
                    <div key={idx} className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                      · {cue}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card
        title="Active checklist questions (Q1-Q11)"
        actions={
          <div className="flex flex-wrap items-center gap-1">
            {isCoordinator && (
              <Button
                type="button"
                size="sm"
                variant={selectedZone === 'GLOBAL' ? 'primary' : 'secondary'}
                onClick={() => setSelectedZone('GLOBAL')}
              >
                Global default
              </Button>
            )}
            {zones.map((z) => (
              <Button
                key={z.code}
                type="button"
                size="sm"
                variant={selectedZone === z.code ? 'primary' : 'secondary'}
                onClick={() => setSelectedZone(z.code)}
              >
                {z.short_name}
              </Button>
            ))}
          </div>
        }
      >
        <div className="p-3 space-y-2.5">
          {questions.map((q) => (
            <div key={q.id} className="p-2.5 rounded border space-y-1.5" style={{ borderColor: 'var(--border-subtle)' }}>
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="text-[11px] font-bold">
                    {q.code} · {q.pillar.replace(/_/g, ' ')}
                  </span>
                  <span
                    className="px-1.5 py-0.5 rounded text-[9.5px] font-semibold"
                    style={{
                      backgroundColor: q.zone ? 'var(--accent-soft)' : 'var(--bg-subtle)',
                      color: q.zone ? 'var(--accent-primary)' : 'var(--text-muted)',
                    }}
                  >
                    {q.zone ? `${q.zone} override` : 'Global default'}
                  </span>
                </div>
                {isCoordinator && (
                  <Button type="button" size="sm" variant="success" onClick={() => handleSaveQuestion(q)}>
                    <Save className="w-3 h-3" /> {selectedZone !== 'GLOBAL' && q.zone === null ? `Override for ${selectedZone}` : 'Save'}
                  </Button>
                )}
              </div>
              {isCoordinator ? (
                <textarea
                  rows={2}
                  value={editingText[q.id] ?? q.text}
                  onChange={(e) => setEditingText((prev) => ({ ...prev, [q.id]: e.target.value }))}
                  className="w-full px-2.5 py-1.5 text-[11px] field-input"
                />
              ) : (
                <div className="text-[11px]">{q.text}</div>
              )}
            </div>
          ))}
        </div>
      </Card>

      <Card title={`Shift assignments (${assignments.length})`}>
        {isCoordinator && (
          <form
            onSubmit={handleAddAssignment}
            className="p-3 border-b grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2 items-end"
            style={{ backgroundColor: 'var(--accent-soft)', borderColor: 'var(--border-subtle)' }}
          >
            <div>
              <label className="block text-[10px] font-semibold mb-1">Role</label>
              <select value={newRole} onChange={(e) => setNewRole(e.target.value)} className="w-full h-[34px] px-2 text-[11px] field-input">
                <option value="team_leader">team_leader</option>
                <option value="shift_supervisor">shift_supervisor</option>
                <option value="mf_manager">mf_manager</option>
                <option value="coordinator">coordinator</option>
                <option value="auditor">auditor</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Zone</label>
              <select value={newZoneAssign} onChange={(e) => setNewZoneAssign(e.target.value as ZoneCode | '')} className="w-full h-[34px] px-2 text-[11px] field-input">
                <option value="">Plant-wide</option>
                {zones.map((z) => <option key={z.code} value={z.code}>{z.code}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Shift</label>
              <select value={newShift} onChange={(e) => setNewShift(e.target.value as ShiftCode | 'ALL')} className="w-full h-[34px] px-2 text-[11px] field-input">
                <option value="A">Shift A</option>
                <option value="B">Shift B</option>
                <option value="C">Shift C</option>
                <option value="ALL">All</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Username</label>
              <input type="text" value={newUsername} onChange={(e) => setNewUsername(e.target.value)} className="w-full h-[34px] px-2 text-[11px] field-input" required />
            </div>
            <div>
              <label className="block text-[10px] font-semibold mb-1">Display name</label>
              <input type="text" value={newDisplayName} onChange={(e) => setNewDisplayName(e.target.value)} className="w-full h-[34px] px-2 text-[11px] field-input" />
            </div>
            <Button type="submit" variant="primary" className="h-[34px]">
              <Plus className="w-3.5 h-3.5" /> Add
            </Button>
          </form>
        )}
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Zone</th>
                <th>Shift</th>
                <th>Role</th>
                <th>Username</th>
                <th>Display name</th>
                {isCoordinator && <th className="text-right">Action</th>}
              </tr>
            </thead>
            <tbody>
              {assignments.map((a) => (
                <tr key={a.id}>
                  <td>{a.zone || 'Plant-wide'}</td>
                  <td>{a.shift}</td>
                  <td>{a.role}</td>
                  <td className="font-semibold">{a.username}</td>
                  <td>{a.display_name}</td>
                  {isCoordinator && (
                    <td className="text-right">
                      <Button type="button" size="sm" variant="secondary" onClick={() => handleToggleAssignment(a)}>
                        {a.active ? 'Deactivate' : 'Activate'}
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
