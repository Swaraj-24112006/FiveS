import React, { useMemo, useState } from 'react';
import type { DashboardSummary, ZoneCode } from '../types';

interface StatusBarsChartProps {
  floorMap: DashboardSummary['floor_map'];
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
}

export const StatusBarsChart: React.FC<StatusBarsChartProps> = ({ floorMap, onSelectSubLine }) => {
  const [targetPct, setTargetPct] = useState(90);
  const [zoneFilter, setZoneFilter] = useState<ZoneCode | 'ALL'>('ALL');

  const barRows = useMemo(() => {
    return floorMap
      .filter((r) => r.combined_score !== null)
      .filter((r) => (zoneFilter === 'ALL' ? true : r.zone === zoneFilter))
      .sort((a, b) => (b.combined_score ?? 0) - (a.combined_score ?? 0));
  }, [floorMap, zoneFilter]);

  if (barRows.length === 0) {
    return (
      <div className="p-6 text-center text-[11px]" style={{ color: 'var(--text-muted)' }}>
        No audited sub-lines for the selected date and filters yet.
      </div>
    );
  }

  const count = barRows.length;
  const chartLeft = 50;
  const chartTop = 18;
  const chartH = 290;
  const chartBottom = chartTop + chartH;
  const step = Math.max(32, Math.floor(960 / count));
  const barW = Math.max(18, Math.min(34, step - 8));
  const svgW = Math.max(760, chartLeft + count * step + 30);
  const targetY = chartBottom - (targetPct / 100) * chartH;

  return (
    <div className="p-3 space-y-3">
      <div
        className="px-3 py-2 rounded border flex flex-wrap items-center justify-between gap-3"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              Zone:
            </label>
            <select
              value={zoneFilter}
              onChange={(e) => setZoneFilter(e.target.value as ZoneCode | 'ALL')}
              className="h-[28px] px-2 text-[11px] font-semibold field-input"
            >
              <option value="ALL">All zones ({barRows.length})</option>
              <option value="MF1">MF1</option>
              <option value="MF2">MF2</option>
              <option value="MF3">MF3</option>
              <option value="M/C">M/C</option>
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <label className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              Target line:
            </label>
            <select
              value={targetPct}
              onChange={(e) => setTargetPct(Number(e.target.value))}
              className="h-[28px] px-2 text-[11px] font-semibold field-input tabular-nums"
            >
              <option value={85}>85%</option>
              <option value={90}>90% (Standard)</option>
              <option value={95}>95% (Excellence)</option>
            </select>
          </div>
        </div>
        <div className="text-[11px] font-semibold tabular-nums">
          <span style={{ color: 'var(--status-success)' }}>
            {barRows.filter((r) => (r.combined_score ?? 0) >= targetPct && r.critical_gate_passed).length} above target
          </span>
          {' · '}
          <span style={{ color: 'var(--status-danger)' }}>
            {barRows.filter((r) => (r.combined_score ?? 0) < targetPct || !r.critical_gate_passed).length} below target
          </span>
        </div>
      </div>

      <div className="overflow-x-auto rounded border p-2" style={{ borderColor: 'var(--border-subtle)' }}>
        <svg viewBox={`0 0 ${svgW} 415`} className="w-full h-auto min-w-[680px] block" role="img" aria-label="5S status bars">
          {[0, 20, 40, 60, 80, 100].map((tick) => {
            const y = chartBottom - (tick / 100) * chartH;
            return (
              <g key={tick}>
                <line x1={chartLeft} y1={y} x2={svgW - 14} y2={y} stroke="var(--border-subtle)" strokeWidth="1" />
                <text x={chartLeft - 8} y={y + 4} textAnchor="end" fontSize="10" fontWeight="600" fill="var(--text-muted)">
                  {tick}%
                </text>
              </g>
            );
          })}

          {barRows.map((row, idx) => {
            const val = row.combined_score ?? 0;
            const x = chartLeft + 8 + idx * step;
            const h = (val / 100) * chartH;
            const y = chartBottom - h;
            const passed = val >= targetPct && row.critical_gate_passed;
            const fill = passed ? 'var(--status-success)' : 'var(--status-danger)';
            return (
              <g
                key={row.sub_line}
                className="cursor-pointer hover:opacity-85"
                onClick={() => onSelectSubLine(row.zone, row.sub_line)}
              >
                <rect x={x} y={y} width={barW} height={h} fill={fill} />
                <text
                  x={x + barW / 2}
                  y={chartBottom + 12}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="600"
                  fill="var(--text-primary)"
                  transform={`rotate(-45 ${x + barW / 2} ${chartBottom + 12})`}
                >
                  {row.sub_line}
                </text>
              </g>
            );
          })}

          <line x1={chartLeft} y1={targetY} x2={svgW - 14} y2={targetY} stroke="var(--text-primary)" strokeWidth="2" />
        </svg>
      </div>
    </div>
  );
};
