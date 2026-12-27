import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  CalendarClock,
  Camera,
  ClipboardCheck,
  Download,
  Flame,
  Map as MapIcon,
  Radar,
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Trophy,
  Wrench,
} from 'lucide-react';
import { getUser } from '../../lib/auth';
import { Button, Toast } from '../../ui';
import { fiveSApi } from './api/fiveSApi';
import { AuditWizard } from './components/AuditWizard';
import { CapaClosureModal } from './components/CapaClosureModal';
import { CapaTracker } from './components/CapaTracker';
import { CommandDashboard } from './components/CommandDashboard';
import { GembaOverrideModal } from './components/GembaOverrideModal';
import { LeaderboardView } from './components/LeaderboardView';
import { PhotoLightbox } from './components/PhotoLightbox';
import { PlannedScheduleView } from './components/PlannedScheduleView';
import type { AnalyticsChartView } from './components/PlantVisualAnalytics';
import { StandardsConfigView } from './components/StandardsConfigView';
import { canViewDashboard, canViewReports, useFiveSData } from './hooks/useFiveSData';
import type { CapaTicketItem, OccurrenceItem, ShiftCode, ZoneCode } from './types';
import { getTodayIstDateStr } from './utils/assets';

type ActiveTab = 'DASHBOARD' | 'LEADERBOARD' | 'AUDIT' | 'PLANNED' | 'CAPA' | 'STANDARDS';

export const FiveSModule: React.FC = () => {
  const user = getUser();
  const canViewDash = canViewDashboard(user?.five_s_role);
  const canViewMgmtReports = canViewReports(user?.five_s_role);
  const [activeTab, setActiveTab] = useState<ActiveTab>(canViewDash ? 'DASHBOARD' : 'CAPA');
  const [chartView, setChartView] = useState<AnalyticsChartView>('FLOOR_MAP');
  const [selectedDate, setSelectedDate] = useState<string>(getTodayIstDateStr());
  const [shiftFilter, setShiftFilter] = useState<ShiftCode | 'ALL'>('ALL');

  const [auditTargetZone, setAuditTargetZone] = useState<ZoneCode>('MF1');
  const [auditTargetSubLine, setAuditTargetSubLine] = useState<string | undefined>(undefined);
  const [linkedOccurrence, setLinkedOccurrence] = useState<OccurrenceItem | null>(null);

  const [gembaZoneCode, setGembaZoneCode] = useState<ZoneCode | null>(null);
  const [closingTicket, setClosingTicket] = useState<CapaTicketItem | null>(null);
  const [lightbox, setLightbox] = useState<{ src?: string; photoId?: string; title: string; subtitle?: string } | null>(
    null
  );
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'alert' } | null>(null);

  const notify = (message: string, tone: 'success' | 'alert' = 'success') => {
    setToast({ message, tone });
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev));
    }, 4500);
  };

  const {
    loading,
    error,
    zones,
    dashboard,
    audits,
    tickets,
    myActions,
    schedules,
    occurrences,
    myDueOccurrences,
    reloadAll,
  } = useFiveSData(selectedDate, shiftFilter, user?.five_s_role);

  const openDashboardChart = (view: AnalyticsChartView) => {
    if (!canViewDash) return;
    setChartView(view);
    setActiveTab('DASHBOARD');
  };

  const handleStartAuditForSubLine = (zone: ZoneCode, subLineCode?: string) => {
    setLinkedOccurrence(null);
    setAuditTargetZone(zone);
    setAuditTargetSubLine(subLineCode);
    setActiveTab('AUDIT');
  };

  const handleStartPlannedAudit = (occ: OccurrenceItem) => {
    setLinkedOccurrence(occ);
    setAuditTargetZone(occ.zone);
    setAuditTargetSubLine(occ.sub_line);
    setActiveTab('AUDIT');
  };

  const handleExportCsv = async () => {
    try {
      await fiveSApi.downloadDailyCsv(selectedDate, shiftFilter);
      notify(`Exported daily CSV report for ${selectedDate}.`, 'success');
    } catch {
      notify('Unable to download CSV report.', 'alert');
    }
  };

  const gembaZone = useMemo(
    () => (gembaZoneCode ? zones.find((z) => z.code === gembaZoneCode) || null : null),
    [gembaZoneCode, zones]
  );

  const latestAuditForGemba = useMemo(() => {
    if (!gembaZoneCode) return null;
    return audits.find((a) => a.zone === gembaZoneCode) || null;
  }, [audits, gembaZoneCode]);

  const closingZone = useMemo(
    () => (closingTicket ? zones.find((z) => z.code === closingTicket.zone) || zones[0] || null : null),
    [closingTicket, zones]
  );

  if (!user) return null;

  const openCapaCount = tickets.filter((t) => t.status !== 'VERIFIED_CLOSED').length;
  const overdueScheduleCount = occurrences.filter((o) => o.status === 'OVERDUE').length;

  return (
    <div className="flex-1 flex flex-col min-h-0">
      {toast && <Toast message={toast.message} tone={toast.tone} />}

      <div
        className="px-3 py-1.5 border-b flex flex-wrap items-center justify-between gap-2"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold">
          <span>
            Role: <strong>{user.five_s_role || 'none'}</strong>
          </span>
          <span style={{ color: 'var(--text-muted)' }}>
            Scope: {user.five_s_mfs.join(', ') || 'none'} · Shifts: {user.five_s_shifts.join(', ') || 'none'}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button type="button" size="sm" variant={myActions.length > 0 ? 'danger' : 'secondary'} onClick={() => setActiveTab('CAPA')}>
            Action queue: {myActions.length}
          </Button>
          <input
            type="date"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="h-[28px] px-2 text-[11px] field-input tabular-nums"
            aria-label="Filter date"
          />
          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value as ShiftCode | 'ALL')}
            className="h-[28px] px-2 text-[11px] field-input"
            aria-label="Filter shift"
          >
            <option value="ALL">All shifts</option>
            {(['A', 'B', 'C'] as ShiftCode[])
              .filter((sh) => user.five_s_shifts.includes('ALL') || user.five_s_shifts.length === 0 || user.five_s_shifts.includes(sh))
              .map((sh) => (
                <option key={sh} value={sh}>
                  Shift {sh}
                </option>
              ))}
          </select>
          {canViewMgmtReports && (
            <Button type="button" size="sm" variant="success" onClick={handleExportCsv}>
              <Download className="w-3.5 h-3.5" /> CSV
            </Button>
          )}
        </div>
      </div>

      <div className="flex-1 flex min-h-0">
        <aside
          className="hidden md:flex flex-col w-[205px] shrink-0 border-r py-2.5 px-2 gap-0.5 select-none"
          style={{ backgroundColor: 'var(--bg-sidebar)', borderColor: 'var(--border-subtle)', color: 'var(--text-sidebar)' }}
        >
          {canViewDash && (
            <>
              <div className="px-2.5 py-1 text-[10px] font-bold opacity-70">Views & analytics</div>
              {[
                { label: 'Plant floor map', icon: <MapIcon className="w-3.5 h-3.5" />, active: activeTab === 'DASHBOARD' && chartView === 'FLOOR_MAP', onClick: () => openDashboardChart('FLOOR_MAP') },
                { label: '5S status bars', icon: <BarChart3 className="w-3.5 h-3.5" />, active: activeTab === 'DASHBOARD' && chartView === 'BAR_STATUS', onClick: () => openDashboardChart('BAR_STATUS') },
                { label: 'Score heat map', icon: <Flame className="w-3.5 h-3.5" />, active: activeTab === 'DASHBOARD' && chartView === 'HEAT_MAP', onClick: () => openDashboardChart('HEAT_MAP') },
                { label: 'Pillar radar', icon: <Radar className="w-3.5 h-3.5" />, active: activeTab === 'DASHBOARD' && chartView === 'RADAR', onClick: () => openDashboardChart('RADAR') },
                { label: 'Trend report', icon: <TrendingUp className="w-3.5 h-3.5" />, active: activeTab === 'DASHBOARD' && chartView === 'MNG_TREND', onClick: () => openDashboardChart('MNG_TREND') },
                ...(canViewMgmtReports
                  ? [{ label: 'Leaderboard', icon: <Trophy className="w-3.5 h-3.5" />, active: activeTab === 'LEADERBOARD', onClick: () => setActiveTab('LEADERBOARD') }]
                  : []),
              ].map((nav) => (
                <button
                  key={nav.label}
                  type="button"
                  onClick={nav.onClick}
                  className="w-full px-2.5 py-1.5 rounded text-left text-[11px] font-semibold flex items-center gap-2 cursor-pointer"
                  style={{
                    backgroundColor: nav.active ? 'var(--bg-topbar)' : 'transparent',
                    color: nav.active ? 'var(--text-on-accent)' : 'var(--text-sidebar)',
                  }}
                >
                  {nav.icon}
                  <span>{nav.label}</span>
                </button>
              ))}
              <div className="px-2.5 pt-3 pb-1 text-[10px] font-bold opacity-70">Workflow & audits</div>
            </>
          )}
          {!canViewDash && (
            <div className="px-2.5 py-1 text-[10px] font-bold opacity-70">Workflow & audits</div>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('CAPA')}
            className="w-full px-2.5 py-1.5 rounded text-left text-[11px] font-semibold flex items-center justify-between gap-2 cursor-pointer"
            style={{
              backgroundColor: activeTab === 'CAPA' ? 'var(--bg-topbar)' : 'transparent',
              color: activeTab === 'CAPA' ? 'var(--text-on-accent)' : 'var(--text-sidebar)',
            }}
          >
            <span className="flex items-center gap-2"><Wrench className="w-3.5 h-3.5" /> CAPA queue</span>
            <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold" style={{ backgroundColor: 'var(--status-warning)', color: 'var(--text-on-accent)' }}>
              {openCapaCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setLinkedOccurrence(null);
              setActiveTab('AUDIT');
            }}
            className="w-full px-2.5 py-1.5 rounded text-left text-[11px] font-semibold flex items-center gap-2 cursor-pointer"
            style={{
              backgroundColor: activeTab === 'AUDIT' ? 'var(--bg-topbar)' : 'transparent',
              color: activeTab === 'AUDIT' ? 'var(--text-on-accent)' : 'var(--text-sidebar)',
            }}
          >
            <Camera className="w-3.5 h-3.5" /> Start audit / spot
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('PLANNED')}
            className="w-full px-2.5 py-1.5 rounded text-left text-[11px] font-semibold flex items-center justify-between gap-2 cursor-pointer"
            style={{
              backgroundColor: activeTab === 'PLANNED' ? 'var(--bg-topbar)' : 'transparent',
              color: activeTab === 'PLANNED' ? 'var(--text-on-accent)' : 'var(--text-sidebar)',
            }}
          >
            <span className="flex items-center gap-2"><CalendarClock className="w-3.5 h-3.5" /> Planned schedule</span>
            {overdueScheduleCount > 0 && (
              <span className="px-1.5 py-0.5 rounded text-[9.5px] font-bold" style={{ backgroundColor: 'var(--status-danger)', color: 'var(--text-on-accent)' }}>
                {overdueScheduleCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('STANDARDS')}
            className="w-full px-2.5 py-1.5 rounded text-left text-[11px] font-semibold flex items-center gap-2 cursor-pointer"
            style={{
              backgroundColor: activeTab === 'STANDARDS' ? 'var(--bg-topbar)' : 'transparent',
              color: activeTab === 'STANDARDS' ? 'var(--text-on-accent)' : 'var(--text-sidebar)',
            }}
          >
            <ShieldCheck className="w-3.5 h-3.5" /> Standards & setup
          </button>

          {user.five_s_role === 'plant_head' && zones[0] && (
            <button
              type="button"
              onClick={() => setGembaZoneCode(zones[0].code)}
              className="mt-2 w-full px-2.5 py-1.5 rounded text-left text-[11px] font-bold flex items-center gap-2 cursor-pointer border"
              style={{
                backgroundColor: 'var(--status-danger-soft)',
                borderColor: 'var(--status-danger)',
                color: 'var(--status-danger)',
              }}
            >
              <ShieldAlert className="w-3.5 h-3.5" /> Gemba override
            </button>
          )}
        </aside>

        <main className="flex-1 min-w-0 p-2.5 sm:p-3 overflow-x-hidden">
          {loading ? (
            <div className="py-16 text-center text-[12px] font-semibold" style={{ color: 'var(--text-muted)' }}>
              Loading 5S Central workspace...
            </div>
          ) : error ? (
            <div
              className="p-4 rounded border space-y-2"
              style={{
                backgroundColor: 'var(--status-danger-soft)',
                borderColor: 'var(--status-danger)',
                color: 'var(--status-danger)',
              }}
            >
              <div className="text-[12.5px] font-bold">
                {error.status === 403 ? 'Access restricted (403)' : 'Unable to load 5S data'}
              </div>
              <div className="text-[11px]">{error.message}</div>
              <Button type="button" size="sm" variant="secondary" onClick={reloadAll}>
                Retry
              </Button>
            </div>
          ) : activeTab === 'DASHBOARD' && canViewDash && dashboard ? (
            <CommandDashboard
              role={user.five_s_role}
              dashboard={dashboard}
              audits={audits}
              tickets={tickets}
              chartView={chartView}
              canExportCsv={canViewMgmtReports}
              onChangeChartView={setChartView}
              onOpenGembaModal={(z) => setGembaZoneCode(z)}
              onStartAuditForSubLine={handleStartAuditForSubLine}
              onOpenTicketClosure={(t) => setClosingTicket(t)}
              onInspectPhoto={(opts) => setLightbox(opts)}
              onNavigateTab={setActiveTab}
              onExportCsv={handleExportCsv}
            />
          ) : activeTab === 'LEADERBOARD' && canViewMgmtReports ? (
            <LeaderboardView zones={zones} onStartAuditForZone={(z) => handleStartAuditForSubLine(z)} />
          ) : activeTab === 'AUDIT' ? (
            <AuditWizard
              user={user}
              zones={zones}
              initialZoneCode={auditTargetZone}
              initialSubLineCode={auditTargetSubLine}
              linkedOccurrence={linkedOccurrence}
              myDueOccurrences={myDueOccurrences}
              onSubmitted={async () => {
                setLinkedOccurrence(null);
                setActiveTab(canViewDash ? 'DASHBOARD' : 'CAPA');
                await reloadAll();
              }}
              onNotify={notify}
              onInspectPhoto={(opts) => setLightbox(opts)}
            />
          ) : activeTab === 'PLANNED' ? (
            <PlannedScheduleView
              user={user}
              zones={zones}
              schedules={schedules}
              occurrences={occurrences}
              myDueOccurrences={myDueOccurrences}
              onStartPlannedAudit={handleStartPlannedAudit}
              onRefresh={reloadAll}
              onNotify={notify}
            />
          ) : activeTab === 'STANDARDS' ? (
            <StandardsConfigView
              user={user}
              zones={zones}
              onNotify={notify}
              onInspectPhoto={(opts) => setLightbox(opts)}
            />
          ) : (
            <CapaTracker
              user={user}
              zones={zones}
              tickets={tickets}
              myActions={myActions}
              onOpenClosure={(t) => setClosingTicket(t)}
              onRefresh={reloadAll}
              onNotify={notify}
              onInspectPhoto={(opts) => setLightbox(opts)}
            />
          )}
        </main>
      </div>

      <nav
        className={`md:hidden fixed bottom-0 inset-x-0 z-30 border-t grid h-[52px] ${canViewMgmtReports ? 'grid-cols-5' : 'grid-cols-4'}`}
        style={{ backgroundColor: 'var(--bg-surface)', borderColor: 'var(--border-subtle)' }}
        aria-label="Mobile navigation"
      >
        {(canViewMgmtReports
          ? [
              { tab: 'DASHBOARD' as const, label: 'Floor', icon: <MapIcon className="w-4 h-4" /> },
              { tab: 'LEADERBOARD' as const, label: 'Leaders', icon: <Trophy className="w-4 h-4" /> },
              { tab: 'AUDIT' as const, label: 'Audit', icon: <ClipboardCheck className="w-4 h-4" /> },
              { tab: 'PLANNED' as const, label: 'Planned', icon: <CalendarClock className="w-4 h-4" /> },
              { tab: 'CAPA' as const, label: `CAPA (${openCapaCount})`, icon: <Wrench className="w-4 h-4" /> },
            ]
          : canViewDash
          ? [
              { tab: 'DASHBOARD' as const, label: 'Floor', icon: <MapIcon className="w-4 h-4" /> },
              { tab: 'AUDIT' as const, label: 'Audit', icon: <ClipboardCheck className="w-4 h-4" /> },
              { tab: 'PLANNED' as const, label: 'Planned', icon: <CalendarClock className="w-4 h-4" /> },
              { tab: 'CAPA' as const, label: `CAPA (${openCapaCount})`, icon: <Wrench className="w-4 h-4" /> },
            ]
          : [
              { tab: 'CAPA' as const, label: `CAPA (${openCapaCount})`, icon: <Wrench className="w-4 h-4" /> },
              { tab: 'AUDIT' as const, label: 'Audit', icon: <ClipboardCheck className="w-4 h-4" /> },
              { tab: 'PLANNED' as const, label: 'Planned', icon: <CalendarClock className="w-4 h-4" /> },
              { tab: 'STANDARDS' as const, label: 'Standards', icon: <ShieldCheck className="w-4 h-4" /> },
            ]
        ).map((item) => (
          <button
            key={item.tab}
            type="button"
            onClick={() => setActiveTab(item.tab)}
            className="flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold cursor-pointer"
            style={{ color: activeTab === item.tab ? 'var(--accent-primary)' : 'var(--text-muted)' }}
          >
            {item.icon}
            <span>{item.label}</span>
          </button>
        ))}
      </nav>

      {gembaZone && (
        <GembaOverrideModal
          user={user}
          zone={gembaZone}
          selectedDate={selectedDate}
          latestAudit={latestAuditForGemba}
          onClose={() => setGembaZoneCode(null)}
          onSaved={reloadAll}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      )}

      {closingTicket && closingZone && (
        <CapaClosureModal
          user={user}
          ticket={closingTicket}
          zone={closingZone}
          onClose={() => setClosingTicket(null)}
          onSaved={reloadAll}
          onNotify={notify}
          onInspectPhoto={(opts) => setLightbox(opts)}
        />
      )}

      {lightbox && (
        <PhotoLightbox
          src={lightbox.src}
          photoId={lightbox.photoId}
          title={lightbox.title}
          subtitle={lightbox.subtitle}
          onClose={() => setLightbox(null)}
        />
      )}
    </div>
  );
};
