import React from 'react';
import { Flame } from 'lucide-react';
import type { DashboardSummary, ZoneCode } from '../types';

interface MinifactoryHeatMapProps {
  heatMap: DashboardSummary['heat_map'];
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
  compact?: boolean;
}

function heatStyle(band: string): { bg: string; border: string; color: string } {
  switch (band) {
    case 'OPTIMAL':
      return { bg: 'var(--status-success)', border: 'var(--status-success)', color: 'var(--text-on-accent)' };
    case 'WATCH':
      return { bg: 'var(--status-watch)', border: 'var(--status-watch)', color: 'var(--text-on-accent)' };
    case 'WARNING':
      return { bg: 'var(--status-orange)', border: 'var(--status-orange)', color: 'var(--text-on-accent)' };
    case 'CRITICAL':
      return { bg: 'var(--status-danger)', border: 'var(--status-danger)', color: 'var(--text-on-accent)' };
    default:
      return { bg: 'var(--status-neutral-soft)', border: 'var(--border-subtle)', color: 'var(--text-primary)' };
  }
}

export const MinifactoryHeatMap: React.FC<MinifactoryHeatMapProps> = ({
  heatMap,
  onSelectSubLine,
  compact = false,
}) => {
  return (
    <div className="space-y-3">
      <div
        className="px-3 py-2 rounded border flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-2">
          <Flame className="w-4 h-4 shrink-0" style={{ color: 'var(--status-orange)' }} />
          <span className="text-[11.5px] font-bold">Minifactory score distribution heat map</span>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-[10px] font-semibold">
          <span style={{ color: 'var(--status-success)' }}>90%+ Optimal</span>
          <span style={{ color: 'var(--status-watch)' }}>85-89% Watch</span>
          <span style={{ color: 'var(--status-orange)' }}>78-84% Warning</span>
          <span style={{ color: 'var(--status-danger)' }}>&lt;78% Critical</span>
          <span style={{ color: 'var(--text-muted)' }}>Pending</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
        {heatMap.map((mf) => (
          <div
            key={mf.zone}
            className="rounded border overflow-hidden"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div
              className="px-2.5 py-1.5 border-b flex items-center justify-between gap-2"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            >
              <div>
                <div className="text-[11.5px] font-bold">{mf.name}</div>
                <div className="text-[10px]" style={{ color: 'var(--text-muted)' }}>
                  {mf.cells.length} sub-lines · {mf.distribution.OPTIMAL} optimal · {mf.distribution.CRITICAL} critical · {mf.distribution.PENDING} pending
                </div>
              </div>
              <div className="text-[12px] font-bold tabular-nums">
                {mf.avg_score !== null ? `${mf.avg_score.toFixed(1)}%` : 'Pending'}
              </div>
            </div>

            <div className={`p-2.5 grid grid-cols-3 sm:grid-cols-4 gap-1.5 ${compact ? '' : ''}`}>
              {mf.cells.map((cell) => {
                const st = heatStyle(cell.heat_band);
                return (
                  <button
                    key={cell.sub_line}
                    type="button"
                    onClick={() => onSelectSubLine(cell.zone, cell.sub_line)}
                    className="rounded border px-2 py-1.5 text-left cursor-pointer relative"
                    style={{ backgroundColor: st.bg, borderColor: st.border, color: st.color }}
                    title={`${cell.sub_line_name}: ${cell.combined_score ?? 'Pending'}`}
                  >
                    <div className="text-[10px] font-bold truncate">{cell.sub_line}</div>
                    <div className="text-[12.5px] font-bold tabular-nums mt-0.5">
                      {cell.combined_score !== null ? `${cell.combined_score.toFixed(1)}%` : 'Pending'}
                    </div>
                    {cell.open_tickets > 0 && (
                      <span
                        className="absolute top-1 right-1 px-1 rounded text-[9px] font-bold"
                        style={{ backgroundColor: 'var(--bg-sidebar)', color: 'var(--text-on-accent)' }}
                      >
                        {cell.open_tickets}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
