import { useCallback, useEffect, useState } from 'react';
import { ApiError } from '../api/client';
import { fiveSApi } from '../api/fiveSApi';
import type {
  AuditRecordItem,
  CapaTicketItem,
  DashboardSummary,
  GembaOverrideItem,
  OccurrenceItem,
  ScheduleItem,
  ShiftCode,
  ZoneItem,
} from '../types';

export function useFiveSData(selectedDate: string, shiftFilter: ShiftCode | 'ALL') {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<{ status?: number; message: string } | null>(null);

  const [zones, setZones] = useState<ZoneItem[]>([]);
  const [dashboard, setDashboard] = useState<DashboardSummary | null>(null);
  const [audits, setAudits] = useState<AuditRecordItem[]>([]);
  const [tickets, setTickets] = useState<CapaTicketItem[]>([]);
  const [myActions, setMyActions] = useState<CapaTicketItem[]>([]);
  const [overrides, setOverrides] = useState<GembaOverrideItem[]>([]);
  const [schedules, setSchedules] = useState<ScheduleItem[]>([]);
  const [occurrences, setOccurrences] = useState<OccurrenceItem[]>([]);
  const [myDueOccurrences, setMyDueOccurrences] = useState<OccurrenceItem[]>([]);

  const reloadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [
        zonesRes,
        dashRes,
        auditsRes,
        ticketsRes,
        myActionsRes,
        overridesRes,
        schedulesRes,
        occRes,
        myDueRes,
      ] = await Promise.all([
        fiveSApi.getZones(),
        fiveSApi.getDashboardSummary(selectedDate, shiftFilter),
        fiveSApi.getAudits(selectedDate, shiftFilter),
        fiveSApi.getTickets(shiftFilter !== 'ALL' ? { shift: shiftFilter } : undefined),
        fiveSApi.getMyActionTickets(),
        fiveSApi.getGembaOverrides(selectedDate),
        fiveSApi.getSchedules(),
        fiveSApi.getOccurrences(shiftFilter !== 'ALL' ? { shift: shiftFilter } : undefined),
        fiveSApi.getMyDueOccurrences(),
      ]);
      setZones(zonesRes);
      setDashboard(dashRes);
      setAudits(auditsRes);
      setTickets(ticketsRes);
      setMyActions(myActionsRes);
      setOverrides(overridesRes);
      setSchedules(schedulesRes);
      setOccurrences(occRes);
      setMyDueOccurrences(myDueRes);
    } catch (err) {
      if (err instanceof ApiError) {
        setError({ status: err.status, message: err.message });
      } else {
        setError({ message: 'Failed to load 5S data from the server.' });
      }
    } finally {
      setLoading(false);
    }
  }, [selectedDate, shiftFilter]);

  useEffect(() => {
    reloadAll();
  }, [reloadAll]);

  return {
    loading,
    error,
    zones,
    dashboard,
    audits,
    tickets,
    myActions,
    overrides,
    schedules,
    occurrences,
    myDueOccurrences,
    reloadAll,
  };
}
