import React from 'react';
import { BarChart3, Flame, Map as MapIcon, Printer, Radar, TrendingUp } from 'lucide-react';
import { Button, Card } from '../../../ui';
import type { DashboardSummary, ZoneCode } from '../types';
import { FloorMapPanel } from './FloorMapPanel';
import { MinifactoryHeatMap } from './MinifactoryHeatMap';
import { StatusBarsChart } from './StatusBarsChart';
import { TargetRadarChart } from './TargetRadarChart';
import { TrendChart } from './TrendChart';

export type AnalyticsChartView = 'FLOOR_MAP' | 'BAR_STATUS' | 'HEAT_MAP' | 'RADAR' | 'MNG_TREND';

interface PlantVisualAnalyticsProps {
  dashboard: DashboardSummary;
  activeView: AnalyticsChartView;
  canExportCsv?: boolean;
  onChangeView: (view: AnalyticsChartView) => void;
  onSelectSubLine: (zone: ZoneCode, subLineCode: string) => void;
  onExportCsv: () => void;
}

export const PlantVisualAnalytics: React.FC<PlantVisualAnalyticsProps> = ({
  dashboard,
  activeView,
  canExportCsv = true,
  onChangeView,
  onSelectSubLine,
  onExportCsv,
}) => {
  const tabs: Array<{ id: AnalyticsChartView; label: string; icon: React.ReactNode }> = [
    { id: 'FLOOR_MAP', label: 'Plant floor map', icon: <MapIcon className="w-3.5 h-3.5" /> },
    { id: 'BAR_STATUS', label: '5S status bars', icon: <BarChart3 className="w-3.5 h-3.5" /> },
    { id: 'HEAT_MAP', label: 'Score heat map', icon: <Flame className="w-3.5 h-3.5" /> },
    { id: 'RADAR', label: 'Pillar radar', icon: <Radar className="w-3.5 h-3.5" /> },
    { id: 'MNG_TREND', label: 'Trend report', icon: <TrendingUp className="w-3.5 h-3.5" /> },
  ];

  return (
    <Card
      actions={
        <div className="flex flex-wrap items-center justify-between gap-2 w-full">
          <div className="flex flex-wrap items-center gap-1">
            {tabs.map((tab) => (
              <Button
                key={tab.id}
                type="button"
                size="sm"
                variant={activeView === tab.id ? 'primary' : 'secondary'}
                onClick={() => onChangeView(tab.id)}
              >
                {tab.icon}
                {tab.label}
              </Button>
            ))}
          </div>
          {canExportCsv && (
            <Button type="button" size="sm" variant="primary" onClick={onExportCsv}>
              <Printer className="w-3.5 h-3.5" />
              Export CSV
            </Button>
          )}
        </div>
      }
    >
      {activeView === 'FLOOR_MAP' && (
        <FloorMapPanel
          floorMap={dashboard.floor_map}
          overallScore={dashboard.counts.overall_plant_score}
          onSelectSubLine={onSelectSubLine}
        />
      )}
      {activeView === 'BAR_STATUS' && (
        <StatusBarsChart floorMap={dashboard.floor_map} onSelectSubLine={onSelectSubLine} />
      )}
      {activeView === 'HEAT_MAP' && (
        <div className="p-3">
          <MinifactoryHeatMap heatMap={dashboard.heat_map} onSelectSubLine={onSelectSubLine} />
        </div>
      )}
      {activeView === 'RADAR' && <TargetRadarChart radar={dashboard.radar} />}
      {activeView === 'MNG_TREND' && (
        <TrendChart trends={dashboard.trends} counts={dashboard.counts} />
      )}
    </Card>
  );
};
