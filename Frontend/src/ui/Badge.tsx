import React from 'react';

export type BadgeTone = 'success' | 'warning' | 'orange' | 'danger' | 'info' | 'purple' | 'neutral';

interface BadgeProps {
  tone?: BadgeTone;
  children: React.ReactNode;
  className?: string;
}

const TONE_MAP: Record<BadgeTone, { bg: string; color: string; border: string }> = {
  success: { bg: 'var(--status-success-soft)', color: 'var(--status-success)', border: 'var(--status-success)' },
  warning: { bg: 'var(--status-warning-soft)', color: 'var(--status-warning)', border: 'var(--status-warning)' },
  orange: { bg: 'var(--status-orange-soft)', color: 'var(--status-orange)', border: 'var(--status-orange)' },
  danger: { bg: 'var(--status-danger-soft)', color: 'var(--status-danger)', border: 'var(--status-danger)' },
  info: { bg: 'var(--accent-soft)', color: 'var(--accent-primary)', border: 'var(--accent-primary)' },
  purple: { bg: 'var(--status-purple-soft)', color: 'var(--status-purple)', border: 'var(--status-purple)' },
  neutral: { bg: 'var(--status-neutral-soft)', color: 'var(--text-muted)', border: 'var(--border-subtle)' },
};

export const Badge: React.FC<BadgeProps> = ({ tone = 'neutral', children, className = '' }) => {
  const cfg = TONE_MAP[tone];
  return (
    <span
      className={`inline-flex items-center px-1.5 py-0.5 rounded border text-[10px] font-semibold whitespace-nowrap shrink-0 ${className}`}
      style={{ backgroundColor: cfg.bg, color: cfg.color, borderColor: cfg.border }}
    >
      {children}
    </span>
  );
};
