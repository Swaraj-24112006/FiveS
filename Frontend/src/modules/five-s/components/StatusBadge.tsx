import React from 'react';
import { Badge, BadgeTone } from '../../../ui';

const STATUS_CFG: Record<string, { tone: BadgeTone; label: string }> = {
  GREEN: { tone: 'success', label: 'Green (90%+)' },
  PASS: { tone: 'success', label: 'Pass' },
  VERIFIED_CLOSED: { tone: 'success', label: 'Verified closed' },
  COMPLETED: { tone: 'success', label: 'Completed' },
  EXPRESS: { tone: 'success', label: 'Express' },
  ON_TIME: { tone: 'info', label: 'On time' },
  AMBER: { tone: 'warning', label: 'Amber (75-89%)' },
  OPEN_PENDING_CLOSURE: { tone: 'orange', label: 'With shift TL' },
  PENDING_VERIFICATION: { tone: 'info', label: 'Supervisor verify' },
  ESCALATED_TO_MANAGER: { tone: 'danger', label: 'Escalated' },
  ESCALATED: { tone: 'danger', label: 'Escalated' },
  DUE_TODAY: { tone: 'warning', label: 'Due today' },
  DELAYED: { tone: 'orange', label: 'Delayed' },
  IN_PROGRESS: { tone: 'info', label: 'In shift window' },
  RED: { tone: 'danger', label: 'Red (<75%)' },
  FAIL: { tone: 'danger', label: 'Failed gate' },
  OVERDUE: { tone: 'danger', label: 'Overdue' },
  CRITICAL_BREACH: { tone: 'danger', label: 'TAT breach' },
  MISMATCH_PENALTY: { tone: 'purple', label: 'Mismatch (-20)' },
  CONFIRMED: { tone: 'success', label: 'Confirmed' },
  PLANNED: { tone: 'info', label: 'Planned' },
  RANDOM: { tone: 'purple', label: 'Random' },
  UPCOMING: { tone: 'neutral', label: 'Upcoming' },
  PENDING: { tone: 'neutral', label: 'Pending' },
};

interface StatusBadgeProps {
  status: string;
  label?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, label }) => {
  const cfg = STATUS_CFG[status] || STATUS_CFG.PENDING;
  return <Badge tone={cfg.tone}>{label || cfg.label}</Badge>;
};
