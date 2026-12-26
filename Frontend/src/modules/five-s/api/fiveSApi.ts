import { apiBlob, apiJson } from './client';
import type {
  AuditRecordItem,
  CapaTicketItem,
  ChecklistQuestion,
  DashboardSummary,
  GembaOverrideItem,
  LeaderboardData,
  OccurrenceItem,
  PhotoKind,
  ResolvedPeople,
  ScheduleItem,
  ShiftAssignmentItem,
  ShiftCode,
  UploadedPhoto,
  ZoneCode,
  ZoneItem,
} from '../types';

interface PagedResponse<T> {
  count: number;
  results: T[];
}

export const fiveSApi = {
  getZones: () => apiJson<ZoneItem[]>('/zones/'),
  getChecklist: (zone?: ZoneCode | 'GLOBAL') =>
    apiJson<ChecklistQuestion[]>(
      zone && zone !== 'GLOBAL' ? `/checklist/?zone=${encodeURIComponent(zone)}` : '/checklist/'
    ),
  createQuestion: (
    body: Omit<ChecklistQuestion, 'id' | 'options'> & {
      options: Array<{ score: number; label: string }>;
    }
  ) =>
    apiJson<ChecklistQuestion>('/checklist/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateQuestion: (id: number, body: Partial<ChecklistQuestion>) =>
    apiJson<ChecklistQuestion>(`/checklist/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  getAssignments: (zone?: ZoneCode) =>
    apiJson<ShiftAssignmentItem[]>(
      zone ? `/assignments/?zone=${encodeURIComponent(zone)}` : '/assignments/'
    ),
  createAssignment: (body: Omit<ShiftAssignmentItem, 'id'>) =>
    apiJson<ShiftAssignmentItem>('/assignments/', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  updateAssignment: (id: number, body: Partial<ShiftAssignmentItem>) =>
    apiJson<ShiftAssignmentItem>(`/assignments/${id}/`, {
      method: 'PATCH',
      body: JSON.stringify(body),
    }),
  resolvePeople: (zone: ZoneCode, shift: ShiftCode, subLine?: string) => {
    const q = new URLSearchParams({ zone, shift });
    if (subLine) q.set('sub_line', subLine);
    return apiJson<ResolvedPeople>(`/people/resolve/?${q.toString()}`);
  },
  uploadPhoto: (blob: Blob, kind: PhotoKind, zone: ZoneCode, shift: ShiftCode) => {
    const form = new FormData();
    form.append('file', blob, `${kind}.jpg`);
    form.append('kind', kind);
    form.append('zone', zone);
    form.append('shift', shift);
    return apiJson<UploadedPhoto>('/photos/', { method: 'POST', body: form });
  },
  fetchPhotoBlob: (photoId: string) => apiBlob(`/photos/${photoId}/`),
  getDashboardSummary: (date: string, shift: ShiftCode | 'ALL') =>
    apiJson<DashboardSummary>(`/dashboard/summary/?date=${encodeURIComponent(date)}&shift=${encodeURIComponent(shift)}`),
  getLeaderboard: (month: string, zone: ZoneCode | 'ALL' = 'ALL', shift: ShiftCode | 'ALL' = 'ALL') =>
    apiJson<LeaderboardData>(
      `/leaderboard/?month=${encodeURIComponent(month)}&zone=${encodeURIComponent(zone)}&shift=${encodeURIComponent(shift)}`
    ),
  getAudits: async (date?: string, shift?: ShiftCode | 'ALL') => {
    const q = new URLSearchParams();
    if (date) q.set('date', date);
    if (shift && shift !== 'ALL') q.set('shift', shift);
    const res = await apiJson<PagedResponse<AuditRecordItem>>(`/audits/?${q.toString()}`);
    return res.results;
  },
  submitAudit: (payload: Record<string, unknown>) =>
    apiJson<AuditRecordItem>('/audits/', { method: 'POST', body: JSON.stringify(payload) }),
  getTickets: async (params?: Record<string, string>) => {
    const q = new URLSearchParams(params || {});
    const res = await apiJson<PagedResponse<CapaTicketItem>>(`/tickets/?${q.toString()}`);
    return res.results;
  },
  getMyActionTickets: () => apiJson<CapaTicketItem[]>('/tickets/my-actions/'),
  getTicketDetail: (id: number) => apiJson<CapaTicketItem>(`/tickets/${id}/`),
  createQuickTicket: (payload: Record<string, unknown>) =>
    apiJson<CapaTicketItem>('/tickets/quick/', { method: 'POST', body: JSON.stringify(payload) }),
  submitTicketClosure: (id: number, afterPhotoId: string, closureNotes: string) =>
    apiJson<CapaTicketItem>(`/tickets/${id}/submit-closure/`, {
      method: 'POST',
      body: JSON.stringify({ after_photo_id: afterPhotoId, closure_notes: closureNotes }),
    }),
  approveTicket: (id: number, note = '') =>
    apiJson<CapaTicketItem>(`/tickets/${id}/approve/`, {
      method: 'POST',
      body: JSON.stringify({ note }),
    }),
  rejectTicket: (id: number, reason: string) =>
    apiJson<CapaTicketItem>(`/tickets/${id}/reject/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  escalateTicket: (id: number, reason: string) =>
    apiJson<CapaTicketItem>(`/tickets/${id}/escalate/`, {
      method: 'POST',
      body: JSON.stringify({ reason }),
    }),
  getSchedules: () => apiJson<ScheduleItem[]>('/schedules/'),
  createSchedule: (payload: Record<string, unknown>) =>
    apiJson<ScheduleItem>('/schedules/', { method: 'POST', body: JSON.stringify(payload) }),
  updateSchedule: (id: number, payload: Record<string, unknown>) =>
    apiJson<ScheduleItem>(`/schedules/${id}/`, { method: 'PATCH', body: JSON.stringify(payload) }),
  getOccurrences: (params?: Record<string, string>) => {
    const q = new URLSearchParams(params || {});
    return apiJson<OccurrenceItem[]>(`/occurrences/?${q.toString()}`);
  },
  getMyDueOccurrences: () => apiJson<OccurrenceItem[]>('/occurrences/my-due/'),
  getGembaOverrides: (date?: string) =>
    apiJson<GembaOverrideItem[]>(`/gemba-overrides/${date ? `?date=${encodeURIComponent(date)}` : ''}`),
  submitGembaOverride: (payload: Record<string, unknown>) =>
    apiJson<GembaOverrideItem>('/gemba-overrides/', { method: 'POST', body: JSON.stringify(payload) }),
  downloadDailyCsv: async (date: string, shift: ShiftCode | 'ALL') => {
    const blob = await apiBlob(
      `/reports/daily.csv?date=${encodeURIComponent(date)}&shift=${encodeURIComponent(shift)}`
    );
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `five_s_daily_report_${date}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },
};
