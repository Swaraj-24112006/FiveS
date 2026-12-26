import React from 'react';
import { Modal } from '../../../ui';
import { AuthenticatedPhoto } from './AuthenticatedPhoto';

interface PhotoLightboxProps {
  src?: string;
  photoId?: string;
  title: string;
  subtitle?: string;
  onClose: () => void;
}

export const PhotoLightbox: React.FC<PhotoLightboxProps> = ({
  src,
  photoId,
  title,
  subtitle,
  onClose,
}) => {
  return (
    <Modal title={title} subtitle={subtitle} onClose={onClose} maxWidthClass="max-w-4xl">
      <div
        className="p-3 overflow-auto flex items-center justify-center"
        style={{ backgroundColor: 'var(--bg-page)' }}
      >
        {photoId ? (
          <AuthenticatedPhoto
            photoId={photoId}
            alt={title}
            className="max-h-[75vh] w-auto max-w-full object-contain rounded border"
            style={{ borderColor: 'var(--border-subtle)' }}
          />
        ) : src ? (
          <img
            src={src}
            alt={title}
            className="max-h-[75vh] w-auto max-w-full object-contain rounded border"
            style={{ borderColor: 'var(--border-subtle)' }}
          />
        ) : null}
      </div>
    </Modal>
  );
};
