import React from 'react';
import type { DashboardSummary } from '../types';

interface TrendChartProps {
  trends: DashboardSummary['trends'];
  counts: DashboardSummary['counts'];
}

export const TrendChart: React.FC<TrendChartProps> = ({ trends, counts }) => {
  const plotted = trends.map((pt, idx) => ({
    ...pt,
    x: 52 + idx * 42,
    y: pt.avg_score !== null ? 180 - (Math.max(0, Math.min(100, pt.avg_score)) / 100) * 150 : null,
  }));

  const linePoints = plotted
    .filter((p) => p.y !== null)
    .map((p) => `${p.x},${p.y}`)
    .join(' ');

  return (
    <div className="p-3 grid grid-cols-1 lg:grid-cols-12 gap-3 items-center">
      <div
        className="lg:col-span-8 rounded border p-3"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11.5px] font-bold">14-day effective 5S score trend</span>
          <span className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            Target 90%
          </span>
        </div>
        <svg viewBox="0 0 640 210" className="w-full h-auto" role="img" aria-label="14-day score trend">
          {[0, 25, 50, 75, 90, 100].map((v) => {
            const y = 180 - (v / 100) * 150;
            return (
              <g key={v}>
                <line x1="40" y1={y} x2="620" y2={y} stroke="var(--border-subtle)" strokeWidth="1" />
                <text x="34" y={y + 4} textAnchor="end" fontSize="9.5" fill="var(--text-muted)">
                  {v}%
                </text>
              </g>
            );
          })}
          <line
            x1="40"
            y1={180 - 0.9 * 150}
            x2="620"
            y2={180 - 0.9 * 150}
            stroke="var(--text-primary)"
            strokeWidth="1.5"
            strokeDasharray="5 4"
          />
          {linePoints && (
            <polyline fill="none" stroke="var(--accent-info)" strokeWidth="2.5" points={linePoints} />
          )}
          {plotted.map((pt) => (
            <g key={pt.date}>
              {pt.y !== null && (
                <>
                  <circle cx={pt.x} cy={pt.y} r="3.5" fill="var(--accent-info)" />
                  <text x={pt.x} y={pt.y - 7} textAnchor="middle" fontSize="8.5" fontWeight="700" fill="var(--text-primary)">
                    {pt.avg_score}%
                  </text>
                </>
              )}
              <text x={pt.x} y="198" textAnchor="middle" fontSize="8.5" fill="var(--text-muted)">
                {pt.date.slice(5)}
              </text>
            </g>
          ))}
        </svg>
      </div>

      <div className="lg:col-span-4 space-y-2.5">
        <div className="p-3 rounded border text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
          <div className="text-[10.5px] font-semibold" style={{ color: 'var(--text-muted)' }}>
            Plant combined score
          </div>
          <div className="text-[26px] font-bold tabular-nums mt-0.5" style={{ color: 'var(--status-success)' }}>
            {counts.overall_plant_score.toFixed(1)}%
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div className="p-2.5 rounded border text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Avg TAT mark</div>
            <div className="text-[18px] font-bold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
              {counts.avg_tat_mark}/100
            </div>
          </div>
          <div className="p-2.5 rounded border text-center" style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}>
            <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Escalated</div>
            <div className="text-[18px] font-bold tabular-nums" style={{ color: 'var(--status-danger)' }}>
              {counts.escalated_tickets}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
