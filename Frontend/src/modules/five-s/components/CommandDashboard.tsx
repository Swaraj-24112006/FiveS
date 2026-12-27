import React, { useMemo } from 'react';
import { AlertOctagon, Camera, CheckCircle2, ClipboardCheck, Clock, Eye, ShieldAlert } from 'lucide-react';
import type { FiveSRole } from '../../../lib/auth';
import { Button, Card } from '../../../ui';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';
import type { AuditRecordItem, CapaTicketItem, DashboardSummary, ZoneCode } from '../types';
import { MinifactoryHeatMap } from './MinifactoryHeatMap';
import { AnalyticsChartView, PlantVisualAnalytics } from './PlantVisualAnalytics';
import { StatusBadge } from './StatusBadge';

interface CommandDashboardProps {
  role: FiveSRole | '';
  dashboard: DashboardSummary;
  audits: AuditRecordItem[];
  tickets: CapaTicketItem[];
  chartView: AnalyticsChartView;
  onChangeChartView: (view: AnalyticsChartView) => void;
  onOpenGembaModal: (zone: ZoneCode) => void;
  onStartAuditForSubLine: (zone: ZoneCode, subLineCode?: string) => void;
  onOpenTicketClosure: (ticket: CapaTicketItem) => void;
  onInspectPhoto: (opts: { photoId?: string; title: string; subtitle?: string }) => void;
  onNavigateTab: (tab: 'DASHBOARD' | 'LEADERBOARD' | 'AUDIT' | 'PLANNED' | 'CAPA' | 'STANDARDS') => void;
  canExportCsv?: boolean;
  onExportCsv: () => void;
}

export const CommandDashboard: React.FC<CommandDashboardProps> = ({
  role,
  dashboard,
  audits,
  tickets,
  chartView,
  onChangeChartView,
  onOpenGembaModal,
  onStartAuditForSubLine,
  onOpenTicketClosure,
  onInspectPhoto,
  onNavigateTab,
  canExportCsv,
  onExportCsv,
}) => {
  const showAllFeedLabels = canExportCsv ?? (role === 'coordinator' || role === 'plant_head' || role === 'mf_manager');
  const criticalFailures = useMemo(
    () => audits.filter((a) => !a.critical_gate_passed),
    [audits]
  );

  const counts = dashboard.counts;

  return (
    <div className="space-y-3 pb-16 sm:pb-4">
      {criticalFailures.map((fail) => (
        <div
          key={fail.id}
          className="rounded-md border-2 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3"
          style={{ backgroundColor: 'var(--status-danger-soft)', borderColor: 'var(--status-danger)' }}
          role="alert"
        >
          <div className="flex items-start gap-2.5">
            <AlertOctagon className="w-5 h-5 shrink-0 mt-0.5" style={{ color: 'var(--status-danger)' }} />
            <div>
              <div className="text-[12px] font-bold" style={{ color: 'var(--status-danger)' }}>
                Critical gate failure: {fail.sub_line} ({fail.zone})
              </div>
              <div className="text-[11px] font-semibold">
                Shift {fail.shift} · {fail.auditor_display_name} · {fail.critical_gate_note || 'Critical check failed'}
              </div>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {fail.critical_gate_photo_id && (
              <Button
                type="button"
                size="sm"
                variant="danger"
                onClick={() =>
                  onInspectPhoto({
                    photoId: fail.critical_gate_photo_id || undefined,
                    title: `Critical failure: ${fail.sub_line}`,
                    subtitle: `${fail.zone} · Shift ${fail.shift}`,
                  })
                }
              >
                Inspect photo
              </Button>
            )}
            <Button type="button" size="sm" variant="secondary" onClick={() => onNavigateTab('CAPA')}>
              Open CAPA queue
            </Button>
          </div>
        </div>
      ))}

      <PlantVisualAnalytics
        dashboard={dashboard}
        activeView={chartView}
        canExportCsv={showAllFeedLabels}
        onChangeView={onChangeChartView}
        onSelectSubLine={onStartAuditForSubLine}
        onExportCsv={onExportCsv}
      />

      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-2">
        <Card className="p-2.5" style={{ borderTop: '3px solid var(--accent-primary)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Plant 5S + TAT score</div>
          <div className="text-[19px] font-bold tabular-nums mt-0.5" style={{ color: counts.overall_plant_score >= 90 ? 'var(--status-success)' : 'var(--status-warning)' }}>
            {counts.overall_plant_score.toFixed(1)}%
          </div>
        </Card>

        <Card className="p-2.5" style={{ borderTop: '3px solid var(--accent-info)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Audits on date</div>
          <div className="mt-0.5 flex items-baseline justify-between">
            <span className="text-[19px] font-bold tabular-nums">{counts.audits_today}</span>
            <span className="text-[10px] font-semibold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
              Plan {counts.planned_today} · Rnd {counts.random_today}
            </span>
          </div>
        </Card>

        <Card className="p-2.5 cursor-pointer" style={{ borderTop: '3px solid var(--status-success)' }}>
          <div onClick={() => onNavigateTab('PLANNED')}>
            <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Planned adherence</div>
            <div className="mt-0.5 flex items-baseline justify-between">
              <span className="text-[19px] font-bold tabular-nums" style={{ color: 'var(--status-success)' }}>
                {counts.planned_adherence_pct}%
              </span>
              <span className="text-[10px] font-semibold tabular-nums" style={{ color: 'var(--text-muted)' }}>
                {counts.overdue_schedules} overdue
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-2.5 cursor-pointer" style={{ borderTop: '3px solid var(--status-orange)' }}>
          <div onClick={() => onNavigateTab('CAPA')}>
            <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>With shift TL</div>
            <div className="mt-0.5 flex items-baseline justify-between">
              <span className="text-[19px] font-bold tabular-nums" style={{ color: counts.open_tickets > 0 ? 'var(--status-orange)' : 'var(--status-success)' }}>
                {counts.open_tickets}
              </span>
              <span className="text-[10px] font-semibold" style={{ color: counts.overdue_tickets > 0 ? 'var(--status-danger)' : 'var(--text-muted)' }}>
                {counts.overdue_tickets} overdue
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-2.5 cursor-pointer" style={{ borderTop: '3px solid var(--status-purple)' }}>
          <div onClick={() => onNavigateTab('CAPA')}>
            <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Verify / Escalated</div>
            <div className="mt-0.5 flex items-baseline justify-between">
              <span className="text-[19px] font-bold tabular-nums" style={{ color: 'var(--accent-primary)' }}>
                {counts.pending_verification_tickets}
              </span>
              <span className="text-[10px] font-semibold" style={{ color: counts.escalated_tickets > 0 ? 'var(--status-danger)' : 'var(--text-muted)' }}>
                {counts.escalated_tickets} escalated
              </span>
            </div>
          </div>
        </Card>

        <Card className="p-2.5" style={{ borderTop: '3px solid var(--status-success)' }}>
          <div className="text-[10px] font-semibold" style={{ color: 'var(--text-muted)' }}>Average TAT mark</div>
          <div className="text-[19px] font-bold tabular-nums mt-0.5" style={{ color: counts.avg_tat_mark >= 85 ? 'var(--status-success)' : 'var(--status-warning)' }}>
            {counts.avg_tat_mark}/100
          </div>
        </Card>
      </div>

      {chartView !== 'HEAT_MAP' && (
        <Card className="p-3">
          <MinifactoryHeatMap heatMap={dashboard.heat_map} onSelectSubLine={onStartAuditForSubLine} compact />
        </Card>
      )}

      <Card title={role === 'plant_head' ? 'Zone rollup & Gemba check' : 'Zone rollup'}>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Zone</th>
                <th className="text-center">Audits (Plan/Rnd)</th>
                <th className="text-right">Audit %</th>
                <th className="text-right">TAT mark</th>
                <th className="text-right">Combined %</th>
                <th className="text-center">Open / Verify / Esc</th>
                <th>Status</th>
                <th className="text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {dashboard.zone_summary.map((r) => (
                <tr key={r.zone}>
                  <td className="font-bold whitespace-nowrap">
                    {r.name}
                    {r.is_esd_zone && (
                      <span
                        className="ml-1.5 px-1.5 py-0.5 rounded text-[9px] font-bold"
                        style={{ backgroundColor: 'var(--bg-topbar)', color: 'var(--text-on-accent)' }}
                      >
                        ESD
                      </span>
                    )}
                  </td>
                  <td className="text-center tabular-nums">
                    {r.audit_count} ({r.planned_count}/{r.random_count})
                  </td>
                  <td className="text-right tabular-nums font-semibold">
                    {r.avg_audit !== null ? `${r.avg_audit}%` : '--'}
                    {r.mismatch_count > 0 && (
                      <span className="ml-1 text-[10px]" style={{ color: 'var(--status-purple)' }}>
                        (-{r.mismatch_count * 20})
                      </span>
                    )}
                  </td>
                  <td className="text-right tabular-nums">{r.avg_tat}</td>
                  <td className="text-right tabular-nums font-bold">
                    {r.combined_score !== null ? `${r.combined_score}%` : '--'}
                  </td>
                  <td className="text-center tabular-nums">
                    {r.open_count} / {r.pending_verify_count} / {r.escalated_count}
                  </td>
                  <td><StatusBadge status={r.status} /></td>
                  <td className="text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {role === 'plant_head' && (
                        <Button type="button" size="sm" variant="danger" onClick={() => onOpenGembaModal(r.zone)}>
                          <ShieldAlert className="w-3 h-3" /> Gemba check
                        </Button>
                      )}
                      <Button type="button" size="sm" variant="primary" onClick={() => onStartAuditForSubLine(r.zone)}>
                        <ClipboardCheck className="w-3 h-3" /> Audit
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Card
        title={showAllFeedLabels ? 'Recent CAPA tickets' : `Your tickets (${tickets.length})`}
        actions={
          <button
            type="button"
            onClick={() => onNavigateTab('CAPA')}
            className="text-[11px] font-semibold underline cursor-pointer"
            style={{ color: 'var(--accent-primary)' }}
          >
            Open full CAPA queue
          </button>
        }
      >
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Ticket</th>
                <th>Sub-line / Type</th>
                <th>Description</th>
                <th>Owner & Verifier</th>
                <th className="text-center">Before / After</th>
                <th className="text-right">TAT</th>
                <th>Stage</th>
              </tr>
            </thead>
            <tbody>
              {tickets.length === 0 ? (
                <tr>
                  <td colSpan={7} className="text-center py-6" style={{ color: 'var(--text-muted)' }}>
                    No tickets recorded in your scope.
                  </td>
                </tr>
              ) : (
                tickets.slice(0, 8).map((t) => (
                  <tr key={t.id}>
                    <td className="font-bold tabular-nums whitespace-nowrap" style={{ color: 'var(--accent-primary)' }}>
                      {t.code}
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="font-semibold">{t.sub_line} (Sh {t.shift})</div>
                      <StatusBadge status={t.audit_type} />
                    </td>
                    <td className="max-w-[260px]">{t.description}</td>
                    <td className="whitespace-nowrap text-[10.5px]">
                      <div className="font-semibold">{t.assigned_owner_display_name}</div>
                      <div style={{ color: 'var(--accent-primary)' }}>Sup: {t.verifier_display_name}</div>
                    </td>
                    <td>
                      <div className="flex items-center justify-center gap-1.5">
                        <AuthenticatedPhoto
                          photoId={t.before_photo_id}
                          alt="Before"
                          className="w-14 h-10 object-cover rounded border cursor-pointer"
                          style={{ borderColor: 'var(--status-orange)' }}
                          onClick={() => onInspectPhoto({ photoId: t.before_photo_id, title: `${t.code} Before` })}
                        />
                        {t.after_photo_id ? (
                          <AuthenticatedPhoto
                            photoId={t.after_photo_id}
                            alt="After"
                            className="w-14 h-10 object-cover rounded border cursor-pointer"
                            style={{ borderColor: 'var(--status-success)' }}
                            onClick={() =>
                              onInspectPhoto({ photoId: t.after_photo_id || undefined, title: `${t.code} After` })
                            }
                          />
                        ) : role === 'team_leader' || role === 'mf_manager' ? (
                          <Button type="button" size="sm" variant="success" onClick={() => onOpenTicketClosure(t)}>
                            <Camera className="w-3 h-3" /> After
                          </Button>
                        ) : (
                          <span className="text-[10px]" style={{ color: 'var(--text-muted)' }}>Pending</span>
                        )}
                      </div>
                    </td>
                    <td className="text-right tabular-nums whitespace-nowrap font-semibold">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {t.tat.formatted_actual}
                      </span>
                      <div className="text-[9.5px]" style={{ color: 'var(--text-muted)' }}>
                        {t.tat.tat_mark}/100
                      </div>
                    </td>
                    <td><StatusBadge status={t.status} /></td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title={showAllFeedLabels ? `Shift audit ledger (${audits.length} audits)` : `Your audits (${audits.length})`}>
        <div className="overflow-x-auto max-h-[260px]">
          <table className="data-table">
            <thead>
              <tr>
                <th>Audit code</th>
                <th>Type</th>
                <th>Sub-line</th>
                <th>Shift</th>
                <th>Auditor</th>
                <th>Gate</th>
                <th className="text-right">Score %</th>
                <th>Status</th>
                <th className="text-right">Overview</th>
              </tr>
            </thead>
            <tbody>
              {audits.length === 0 ? (
                <tr>
                  <td colSpan={9} className="text-center py-6" style={{ color: 'var(--text-muted)' }}>
                    No audits submitted for this date and shift filter.
                  </td>
                </tr>
              ) : (
                audits.map((a) => (
                  <tr key={a.id}>
                    <td className="font-semibold tabular-nums">{a.code}</td>
                    <td><StatusBadge status={a.audit_type} /></td>
                    <td className="font-bold">{a.sub_line}</td>
                    <td>Shift {a.shift}</td>
                    <td>{a.auditor_display_name}</td>
                    <td><StatusBadge status={a.critical_gate_passed ? 'PASS' : 'FAIL'} /></td>
                    <td className="text-right tabular-nums font-bold">{a.effective_score_pct}%</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td className="text-right">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={() =>
                          onInspectPhoto({
                            photoId: a.overview_photo_id,
                            title: `${a.sub_line} overview`,
                            subtitle: `${a.code} · Shift ${a.shift}`,
                          })
                        }
                      >
                        <Eye className="w-3 h-3" /> View
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
