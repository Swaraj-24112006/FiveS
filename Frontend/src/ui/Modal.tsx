import React from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  title,
  subtitle,
  onClose,
  children,
  maxWidthClass = 'max-w-4xl',
}) => {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 overflow-y-auto"
      style={{ backgroundColor: 'var(--backdrop-overlay)' }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`panel-surface w-full ${maxWidthClass} max-h-[94vh] flex flex-col overflow-hidden my-auto shadow-xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="panel-header px-4 py-3 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <div className="text-[12.5px] font-bold truncate">{title}</div>
            {subtitle && (
              <div className="text-[10.5px] truncate" style={{ color: 'var(--text-muted)' }}>
                {subtitle}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded border cursor-pointer"
            style={{ backgroundColor: 'var(--bg-input)', borderColor: 'var(--border-subtle)', color: 'var(--text-primary)' }}
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
};
