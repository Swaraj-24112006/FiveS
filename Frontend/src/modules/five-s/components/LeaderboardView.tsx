import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, Trophy } from 'lucide-react';
import { Card } from '../../../ui';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type { LeaderboardData, ShiftCode, ZoneCode, ZoneItem } from '../types';
import { getTodayIstDateStr } from '../utils/assets';

interface LeaderboardViewProps {
  zones: ZoneItem[];
  onStartAuditForZone: (zone: ZoneCode) => void;
}

export const LeaderboardView: React.FC<LeaderboardViewProps> = ({ zones, onStartAuditForZone }) => {
  const [monthOffset, setMonthOffset] = useState(0);
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');
  const [shiftFilter, setShiftFilter] = useState<ShiftCode | 'ALL'>('ALL');
  const [data, setData] = useState<LeaderboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const monthKey = React.useMemo(() => {
    const [y, m] = getTodayIstDateStr().split('-').map(Number);
    const dt = new Date(y, m - 1 + monthOffset, 1);
    return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}`;
  }, [monthOffset]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fiveSApi
      .getLeaderboard(monthKey, zoneFilter, shiftFilter)
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof ApiError ? err.message : 'Unable to load leaderboard.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [monthKey, zoneFilter, shiftFilter]);

  return (
    <div className="space-y-3 pb-16 sm:pb-4">
      <Card
        title="Monthly 5S & turnaround leaderboard (70% audit + 30% TAT)"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex items-center rounded border h-[30px]" style={{ borderColor: 'var(--border-subtle)' }}>
              <button
                type="button"
                onClick={() => setMonthOffset((m) => m - 1)}
                className="px-2 h-full cursor-pointer"
                aria-label="Previous month"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              <span className="px-2 text-[11px] font-bold tabular-nums">{monthKey}</span>
              <button
                type="button"
                onClick={() => setMonthOffset((m) => m + 1)}
                className="px-2 h-full cursor-pointer"
                aria-label="Next month"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="h-[30px] px-2 text-[11px] field-input"
            >
              <option value="ALL">All zones</option>
              {zones.map((z) => (
                <option key={z.code} value={z.code}>{z.code}</option>
              ))}
            </select>
            <select
              value={shiftFilter}
              onChange={(e) => setShiftFilter(e.target.value as ShiftCode | 'ALL')}
              className="h-[30px] px-2 text-[11px] field-input"
            >
              <option value="ALL">All shifts</option>
              <option value="A">Shift A</option>
              <option value="B">Shift B</option>
              <option value="C">Shift C</option>
            </select>
          </div>
        }
      >
        {loading ? (
          <div className="p-6 text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>Loading leaderboard...</div>
        ) : error ? (
          <div className="p-6 text-center text-[11px]" style={{ color: 'var(--status-danger)' }}>{error}</div>
        ) : data ? (
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-16 text-center">Rank</th>
                  <th>Zone</th>
                  <th className="text-center">Audits (Plan/Rnd)</th>
                  <th className="text-right">Avg audit %</th>
                  <th className="text-center">Tickets closed / total</th>
                  <th className="text-right">Turnaround score</th>
                  <th className="text-right">Composite score</th>
                </tr>
              </thead>
              <tbody>
                {data.zones.map((row) => (
                  <tr key={row.zone} onClick={() => onStartAuditForZone(row.zone)} className="cursor-pointer">
                    <td className="text-center font-bold">
                      {row.rank !== null ? (
                        <span className="inline-flex items-center gap-1">
                          {row.rank === 1 && <Trophy className="w-3.5 h-3.5" style={{ color: 'var(--status-warning)' }} />}
                          #{row.rank}
                        </span>
                      ) : (
                        '--'
                      )}
                    </td>
                    <td className="font-bold">{row.name}</td>
                    <td className="text-center tabular-nums">
                      {row.audit_count} ({row.planned_audits}/{row.random_audits})
                    </td>
                    <td className="text-right tabular-nums">
                      {row.avg_audit_pct !== null ? `${row.avg_audit_pct.toFixed(1)}%` : '--'}
                    </td>
                    <td className="text-center tabular-nums">
                      {row.closed_tickets} / {row.ticket_count}
                    </td>
                    <td className="text-right tabular-nums">
                      {row.avg_tat_score !== null ? `${row.avg_tat_score.toFixed(1)}` : '--'}
                    </td>
                    <td className="text-right tabular-nums font-bold" style={{ color: 'var(--accent-primary)' }}>
                      {row.composite_score !== null ? row.composite_score.toFixed(2) : 'No audits'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </Card>

      {data && (
        <Card title="Team leader monthly ranking">
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="w-16 text-center">Rank</th>
                  <th>Team leader</th>
                  <th>Zone / Shift</th>
                  <th className="text-right">Audits</th>
                  <th className="text-right">Avg audit %</th>
                  <th className="text-center">Tickets closed / total</th>
                  <th className="text-right">Turnaround score</th>
                  <th className="text-right">Composite</th>
                </tr>
              </thead>
              <tbody>
                {data.team_leaders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-6" style={{ color: 'var(--text-muted)' }}>
                      No team leader records for this month.
                    </td>
                  </tr>
                ) : (
                  data.team_leaders.map((tl) => (
                    <tr key={`${tl.zone}-${tl.shift}-${tl.username}`}>
                      <td className="text-center font-bold">{tl.rank !== null ? `#${tl.rank}` : '--'}</td>
                      <td className="font-semibold">{tl.display_name}</td>
                      <td>{tl.zone} · Shift {tl.shift}</td>
                      <td className="text-right tabular-nums">{tl.audit_count}</td>
                      <td className="text-right tabular-nums">
                        {tl.avg_audit_pct !== null ? `${tl.avg_audit_pct.toFixed(1)}%` : '--'}
                      </td>
                      <td className="text-center tabular-nums">{tl.closed_tickets} / {tl.ticket_count}</td>
                      <td className="text-right tabular-nums">
                        {tl.avg_tat_score !== null ? tl.avg_tat_score.toFixed(1) : '--'}
                      </td>
                      <td className="text-right tabular-nums font-bold">
                        {tl.composite_score !== null ? tl.composite_score.toFixed(2) : 'No audits'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </div>
  );
};
