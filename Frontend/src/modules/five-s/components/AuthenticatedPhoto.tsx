import React from 'react';
import { usePhotoUrl } from '../hooks/usePhotoUrl';

interface AuthPhotoProps {
  photoId: string;
  alt: string;
  className?: string;
  style?: React.CSSProperties;
  onClick?: (resolvedUrl: string) => void;
}

export const AuthenticatedPhoto: React.FC<AuthPhotoProps> = ({
  photoId,
  alt,
  className = '',
  style,
  onClick,
}) => {
  const { url, loading, error } = usePhotoUrl(photoId);

  if (loading) {
    return (
      <div
        className={`flex items-center justify-center text-[10px] ${className}`}
        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--text-muted)', ...style }}
      >
        Loading...
      </div>
    );
  }

  if (error || !url) {
    return (
      <div
        className={`flex items-center justify-center text-[10px] ${className}`}
        style={{ backgroundColor: 'var(--bg-subtle)', color: 'var(--status-danger)', ...style }}
      >
        Restricted
      </div>
    );
  }

  return (
    <img
      src={url}
      alt={alt}
      className={className}
      style={style}
      onClick={onClick ? () => onClick(url) : undefined}
    />
  );
};
