import React from 'react';

export type ButtonVariant = 'primary' | 'success' | 'danger' | 'secondary' | 'ghost';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: 'sm' | 'md';
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'primary',
  size = 'md',
  className = '',
  style,
  children,
  ...rest
}) => {
  const variantStyles: Record<ButtonVariant, React.CSSProperties> = {
    primary: {
      backgroundColor: 'var(--accent-primary)',
      color: 'var(--text-on-accent)',
      borderColor: 'var(--accent-primary)',
    },
    success: {
      backgroundColor: 'var(--status-success)',
      color: 'var(--text-on-accent)',
      borderColor: 'var(--status-success)',
    },
    danger: {
      backgroundColor: 'var(--status-danger)',
      color: 'var(--text-on-accent)',
      borderColor: 'var(--status-danger)',
    },
    secondary: {
      backgroundColor: 'var(--bg-input)',
      color: 'var(--text-primary)',
      borderColor: 'var(--border-subtle)',
    },
    ghost: {
      backgroundColor: 'transparent',
      color: 'var(--text-primary)',
      borderColor: 'transparent',
    },
  };

  const sizeClass = size === 'sm' ? 'min-h-[28px] px-2.5 py-1 text-[10.5px]' : 'min-h-[36px] px-3.5 py-1.5 text-[11px]';

  return (
    <button
      {...rest}
      className={`inline-flex items-center justify-center gap-1.5 rounded border font-semibold cursor-pointer disabled:opacity-45 disabled:cursor-not-allowed ${sizeClass} ${className}`}
      style={{ ...variantStyles[variant], ...style }}
    >
      {children}
    </button>
  );
};
