import React from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';

interface ToastProps {
  message: string;
  tone: 'success' | 'alert';
}

export const Toast: React.FC<ToastProps> = ({ message, tone }) => {
  return (
    <div className="fixed top-14 right-3 z-50 max-w-md">
      <div
        className="px-3.5 py-2.5 rounded-md border shadow-xl flex items-center gap-2 text-[11px] font-bold"
        style={{
          backgroundColor: tone === 'alert' ? 'var(--status-danger)' : 'var(--status-success)',
          borderColor: 'var(--border-strong)',
          color: 'var(--text-on-accent)',
        }}
      >
        {tone === 'alert' ? <ShieldAlert className="w-4 h-4 shrink-0" /> : <CheckCircle2 className="w-4 h-4 shrink-0" />}
        <span>{message}</span>
      </div>
    </div>
  );
};
