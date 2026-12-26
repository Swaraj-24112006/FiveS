import React from 'react';

interface CardProps {
  title?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}

export const Card: React.FC<CardProps> = ({ title, actions, children, className = '', style }) => {
  return (
    <section className={`panel-surface overflow-hidden ${className}`} style={style}>
      {(title || actions) && (
        <div className="panel-header px-3 py-2 flex flex-wrap items-center justify-between gap-2">
          {title && <span className="text-[11.5px] font-bold">{title}</span>}
          {actions && <div className="flex flex-wrap items-center gap-1.5">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
};
