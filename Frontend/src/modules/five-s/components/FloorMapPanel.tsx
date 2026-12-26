import React, { useMemo, useState } from 'react';
import { Flame } from 'lucide-react';
import type { DashboardSummary, ZoneCode } from '../types';

interface FloorMapPanelProps {
  floorMap: DashboardSummary['floor_map'];
  overallScore: number;
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
}

function getBandFillVar(
  cell: DashboardSummary['floor_map'][number],
  useHeatBands: boolean
): string {
  if (cell.combined_score === null) return 'var(--status-neutral)';
  if (!cell.critical_gate_passed || cell.combined_score < 75) return 'var(--status-danger)';
  if (useHeatBands && cell.combined_score < 84) return 'var(--status-orange)';
  if (cell.combined_score < 90) return 'var(--status-warning)';
  if (useHeatBands && cell.combined_score < 93) return 'var(--status-watch)';
  return 'var(--status-success)';
}

function getScoreTextVar(score: number | null, gatePassed: boolean): string {
  if (score === null) return 'var(--text-muted)';
  if (!gatePassed || score < 75) return 'var(--status-danger)';
  if (score < 90) return 'var(--status-warning)';
  return 'var(--status-success)';
}

export const FloorMapPanel: React.FC<FloorMapPanelProps> = ({
  floorMap,
  overallScore,
  onSelectSubLine,
}) => {
  const [hoveredCode, setHoveredCode] = useState<string | null>(null);
  const [heatGradient, setHeatGradient] = useState(false);

  const rankedRows = useMemo(
    () => [...floorMap].sort((a, b) => (b.combined_score ?? -1) - (a.combined_score ?? -1)),
    [floorMap]
  );

  const hoveredRow = useMemo(
    () => (hoveredCode ? floorMap.find((r) => r.sub_line === hoveredCode) || null : null),
    [hoveredCode, floorMap]
  );

  const half = Math.ceil(rankedRows.length / 2);
  const leftRows = rankedRows.slice(0, half);
  const rightRows = rankedRows.slice(half);

  return (
    <div className="p-3 space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-[11px] font-semibold" style={{ color: 'var(--text-muted)' }}>
          Plant overall:{' '}
          <span className="font-bold tabular-nums" style={{ color: 'var(--status-success)' }}>
            {overallScore.toFixed(1)}%
          </span>{' '}
          · Click any cell to start an audit
        </div>

        <button
          type="button"
          onClick={() => setHeatGradient((v) => !v)}
          className="px-2.5 py-1 rounded border text-[10.5px] font-semibold inline-flex items-center gap-1 cursor-pointer"
          style={{
            backgroundColor: heatGradient ? 'var(--status-orange-soft)' : 'var(--bg-input)',
            borderColor: heatGradient ? 'var(--status-orange)' : 'var(--border-subtle)',
            color: heatGradient ? 'var(--status-orange)' : 'var(--text-primary)',
          }}
        >
          <Flame className="w-3.5 h-3.5" />
          {heatGradient ? 'Heat bands: on' : 'Heat bands'}
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-3 items-start">
        <div className="xl:col-span-7">
          <div
            className="rounded border overflow-x-auto"
            style={{ borderColor: 'var(--border-strong)', backgroundColor: 'var(--bg-surface)' }}
          >
            <svg
              viewBox="0 0 760 630"
              className="w-full h-auto min-w-[520px] block"
              role="img"
              aria-label="5S Central plant floor map"
            >
              <rect x="0" y="0" width="760" height="630" fill="var(--bg-surface)" />
              <rect x="94" y="14" width="28" height="222" fill="var(--status-orange)" stroke="var(--border-strong)" strokeWidth="1" opacity="0.88" />
              <text x="108" y="128" textAnchor="middle" fontSize="8" fontWeight="700" fill="var(--text-primary)" transform="rotate(-90 108 128)">
                Aisle West
              </text>
              <rect x="652" y="18" width="66" height="162" fill="var(--status-success)" stroke="var(--border-strong)" strokeWidth="1" opacity="0.88" />
              <text x="685" y="102" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--text-primary)">
                FG Canopy
              </text>
              <rect x="100" y="566" width="248" height="24" fill="var(--status-success)" stroke="var(--border-strong)" strokeWidth="1" opacity="0.88" />
              <text x="224" y="581" textAnchor="middle" fontSize="9.5" fontWeight="700" fill="var(--text-primary)">
                Plant ops standup zone
              </text>

              {floorMap.map((row) => {
                const { x, y, w, h } = row.map_rect;
                const fill = getBandFillVar(row, heatGradient);
                const isHovered = hoveredCode === row.sub_line;
                const fontSize = w < 62 ? 8.5 : w < 90 ? 9.5 : 10.5;
                return (
                  <g
                    key={row.sub_line}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredCode(row.sub_line)}
                    onMouseLeave={() => setHoveredCode(null)}
                    onClick={() => onSelectSubLine(row.zone, row.sub_line)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={w}
                      height={h}
                      fill={fill}
                      stroke={isHovered ? 'var(--text-primary)' : 'var(--border-strong)'}
                      strokeWidth={isHovered ? '2.5' : '1.1'}
                      opacity={isHovered ? 1 : 0.92}
                    />
                    <text
                      x={x + w / 2}
                      y={y + h / 2 - (h > 42 ? 5 : 0)}
                      textAnchor="middle"
                      dominantBaseline="middle"
                      fontSize={fontSize}
                      fontWeight="700"
                      fill="var(--text-primary)"
                    >
                      {row.sub_line}
                    </text>
                    {h > 42 && (
                      <text
                        x={x + w / 2}
                        y={y + h / 2 + 11}
                        textAnchor="middle"
                        dominantBaseline="middle"
                        fontSize="8.5"
                        fontWeight="700"
                        fill="var(--text-primary)"
                      >
                        {row.combined_score !== null ? `${row.combined_score.toFixed(1)}%` : 'Pending'}
                      </text>
                    )}
                  </g>
                );
              })}

              <g transform="translate(506, 586)">
                <rect x="0" y="0" width="58" height="28" fill="var(--status-danger)" stroke="var(--border-strong)" strokeWidth="0.8" />
                <text x="29" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-on-accent)">70%</text>
                <rect x="58" y="0" width="58" height="28" fill="var(--status-orange)" stroke="var(--border-strong)" strokeWidth="0.8" />
                <text x="87" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-on-accent)">80%</text>
                <rect x="116" y="0" width="58" height="28" fill="var(--status-warning)" stroke="var(--border-strong)" strokeWidth="0.8" />
                <text x="145" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-primary)">90%</text>
                <rect x="174" y="0" width="64" height="28" fill="var(--status-success)" stroke="var(--border-strong)" strokeWidth="0.8" />
                <text x="206" y="18" textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--text-on-accent)">100%</text>
              </g>
            </svg>

            <div
              className="px-3 py-1.5 border-t flex flex-wrap items-center justify-between gap-2 text-[10.5px]"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
            >
              {hoveredRow ? (
                <>
                  <span className="font-bold">
                    {hoveredRow.sub_line} ({hoveredRow.sub_line_name}) · Zone {hoveredRow.zone}
                  </span>
                  <span
                    className="font-bold tabular-nums"
                    style={{ color: getScoreTextVar(hoveredRow.combined_score, hoveredRow.critical_gate_passed) }}
                  >
                    Audit: {hoveredRow.audit_score ?? '--'}% · TAT: {hoveredRow.tat_mark ?? 100} · Combined:{' '}
                    {hoveredRow.combined_score !== null ? `${hoveredRow.combined_score.toFixed(1)}%` : 'Pending'}
                  </span>
                </>
              ) : (
                <>
                  <span style={{ color: 'var(--text-muted)' }}>
                    Hover a cell for breakdown · Click to open audit
                  </span>
                  <span className="font-semibold" style={{ color: 'var(--text-muted)' }}>
                    Grey = Pending audit
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="xl:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-2">
          {[
            { rows: leftRows, offset: 0 },
            { rows: rightRows, offset: half },
          ].map((col, idx) => (
            <div
              key={idx}
              className="rounded border overflow-hidden"
              style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
            >
              <table className="data-table">
                <thead>
                  <tr>
                    <th className="w-9 text-center">No.</th>
                    <th>Sub-line</th>
                    <th className="text-right">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {col.rows.map((r, rIdx) => (
                    <tr
                      key={r.sub_line}
                      onMouseEnter={() => setHoveredCode(r.sub_line)}
                      onMouseLeave={() => setHoveredCode(null)}
                      onClick={() => onSelectSubLine(r.zone, r.sub_line)}
                      className="cursor-pointer"
                    >
                      <td className="text-center font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {col.offset + rIdx + 1}
                      </td>
                      <td className="font-semibold truncate max-w-[120px]" title={r.sub_line_name}>
                        {r.sub_line}
                      </td>
                      <td
                        className="text-right font-bold tabular-nums"
                        style={{ color: getScoreTextVar(r.combined_score, r.critical_gate_passed) }}
                      >
                        {r.combined_score !== null ? `${r.combined_score.toFixed(1)}%` : 'Pending'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
