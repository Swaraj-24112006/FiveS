import React, { useEffect, useRef, useState } from 'react';
import { Camera, CheckCircle2, Eye, RefreshCw, ShieldAlert, Smartphone, Video, VideoOff } from 'lucide-react';
import { fiveSApi } from '../api/fiveSApi';
import { ApiError } from '../api/client';
import { Button } from '../../../ui';
import type { PhotoKind, ShiftCode, UploadedPhoto, ZoneItem } from '../types';
import { GOLDEN_PHOTOS_BY_ZONE } from '../utils/assets';
import { stampCanvasToBlob, watermarkFileToBlob } from '../utils/cameraWatermark';

interface LiveCameraCaptureProps {
  zone: ZoneItem;
  shift: ShiftCode;
  auditorName: string;
  label: string;
  kind: PhotoKind;
  uploadedPhoto: UploadedPhoto | null;
  previewUrl?: string | null;
  onUploaded: (photo: UploadedPhoto, previewUrl: string) => void;
  showReference?: boolean;
  customReferencePhotoUrl?: string;
  customReferencePhotoId?: string;
  customReferenceTitle?: string;
  customReferenceCaption?: string;
  compact?: boolean;
  onInspectPhoto?: (opts: { src?: string; photoId?: string; title: string; subtitle?: string }) => void;
}

export const LiveCameraCapture: React.FC<LiveCameraCaptureProps> = ({
  zone,
  shift,
  auditorName,
  label,
  kind,
  uploadedPhoto,
  previewUrl,
  onUploaded,
  showReference = true,
  customReferencePhotoUrl,
  customReferenceTitle,
  customReferenceCaption,
  compact = false,
  onInspectPhoto,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nativeCameraInputRef = useRef<HTMLInputElement | null>(null);

  const [isStreamActive, setIsStreamActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [localPreview, setLocalPreview] = useState<string | null>(previewUrl || null);

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsStreamActive(false);
  };

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  useEffect(() => {
    if (!uploadedPhoto) {
      setLocalPreview(null);
    } else if (previewUrl) {
      setLocalPreview(previewUrl);
    }
  }, [uploadedPhoto, previewUrl]);

  const startLiveCamera = async () => {
    setCameraError(null);
    if (!window.isSecureContext) {
      setCameraError(
        'Phone or remote camera access requires HTTPS. Open via HTTPS or use localhost on this machine.'
      );
      return;
    }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setCameraError('Live WebRTC stream is unavailable in this browser. Use the mobile camera input.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsStreamActive(true);
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play().catch(() => {});
        }
      }, 50);
    } catch {
      setCameraError('Camera access was blocked or no camera was detected. Use the mobile rear camera button.');
    }
  };

  const uploadStampedBlob = async (blob: Blob, blobPreviewUrl: string) => {
    const uploaded = await fiveSApi.uploadPhoto(blob, kind, zone.code, shift);
    setLocalPreview(blobPreviewUrl);
    onUploaded(uploaded, blobPreviewUrl);
  };

  const captureFromVideo = async () => {
    if (!videoRef.current) return;
    setIsUploading(true);
    setCameraError(null);
    try {
      const stamped = await stampCanvasToBlob(videoRef.current, {
        zoneCode: zone.code,
        zoneName: zone.name,
        shift,
        auditorName,
        label,
        badgeType: kind,
      });
      stopCameraStream();
      await uploadStampedBlob(stamped.blob, stamped.previewUrl);
    } catch (err) {
      setCameraError(err instanceof ApiError ? err.message : 'Failed to capture and upload photo.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleNativeCameraInput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    setCameraError(null);
    try {
      const stamped = await watermarkFileToBlob(file, {
        zoneCode: zone.code,
        zoneName: zone.name,
        shift,
        auditorName,
        label,
        badgeType: kind,
      });
      await uploadStampedBlob(stamped.blob, stamped.previewUrl);
    } catch (err) {
      setCameraError(err instanceof ApiError ? err.message : 'Could not upload captured photo.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const refPhotoUrl = customReferencePhotoUrl || GOLDEN_PHOTOS_BY_ZONE[zone.code];
  const refTitle = customReferenceTitle || `Golden standard: ${zone.short_name}`;
  const refCaption = customReferenceCaption || zone.golden_standard_caption;

  return (
    <div
      className="rounded-md border overflow-hidden"
      style={{
        backgroundColor: 'var(--bg-input)',
        borderColor: uploadedPhoto ? 'var(--status-success)' : 'var(--border-subtle)',
      }}
    >
      <div
        className="px-3 py-2 flex flex-wrap items-center justify-between gap-2 border-b"
        style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)' }}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <Camera
            className="w-3.5 h-3.5 shrink-0"
            style={{ color: uploadedPhoto ? 'var(--status-success)' : 'var(--accent-info)' }}
          />
          <span className="text-[11px] font-bold truncate">{label}</span>
        </div>
        <div className="text-[10px] font-semibold">
          {uploadedPhoto ? (
            <span className="inline-flex items-center gap-1" style={{ color: 'var(--status-success)' }}>
              <CheckCircle2 className="w-3.5 h-3.5" />
              Uploaded ({uploadedPhoto.display_timestamp})
            </span>
          ) : (
            <span style={{ color: 'var(--status-warning)' }}>Live camera capture required</span>
          )}
        </div>
      </div>

      <div className={`p-2.5 grid gap-2.5 ${showReference ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1'}`}>
        {showReference && (
          <div
            className="flex flex-col rounded border overflow-hidden"
            style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
          >
            <div
              className="px-2.5 py-1.5 flex items-center justify-between border-b text-[10px] font-bold"
              style={{ backgroundColor: 'var(--bg-table-head)', borderColor: 'var(--border-subtle)', color: 'var(--accent-info)' }}
            >
              <span>{refTitle}</span>
              {onInspectPhoto && (
                <button
                  type="button"
                  onClick={() => onInspectPhoto({ src: refPhotoUrl, title: refTitle, subtitle: refCaption })}
                  className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                  style={{ color: 'var(--text-muted)' }}
                >
                  <Eye className="w-3 h-3" /> Zoom
                </button>
              )}
            </div>
            <div className={`relative w-full overflow-hidden bg-slate-950 ${compact ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
              <img src={refPhotoUrl} alt={refTitle} className="w-full h-full object-cover" />
              <div
                className="px-2.5 py-1.5 text-[10px] leading-tight border-t"
                style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-subtle)', color: 'var(--text-muted)' }}
              >
                {refCaption}
              </div>
            </div>
          </div>
        )}

        <div
          className="flex flex-col rounded border overflow-hidden"
          style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-surface)' }}
        >
          <div
            className="px-2.5 py-1.5 flex items-center justify-between border-b text-[10px] font-bold"
            style={{ backgroundColor: 'var(--bg-table-head)', borderColor: 'var(--border-subtle)' }}
          >
            <span style={{ color: uploadedPhoto ? 'var(--status-success)' : 'var(--text-primary)' }}>
              {uploadedPhoto ? 'Captured floor evidence' : 'Live floor viewfinder'}
            </span>
            {localPreview && onInspectPhoto && (
              <button
                type="button"
                onClick={() =>
                  onInspectPhoto({
                    src: localPreview,
                    title: label,
                    subtitle: `${zone.name} · Shift ${shift}`,
                  })
                }
                className="inline-flex items-center gap-1 hover:underline cursor-pointer"
                style={{ color: 'var(--accent-info)' }}
              >
                <Eye className="w-3 h-3" /> Inspect
              </button>
            )}
          </div>

          <div className={`relative w-full bg-slate-950 flex items-center justify-center overflow-hidden ${compact ? 'aspect-[16/10]' : 'aspect-[4/3]'}`}>
            {isStreamActive ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
            ) : localPreview ? (
              <img src={localPreview} alt={label} className="w-full h-full object-cover" />
            ) : (
              <div className="p-4 text-center flex flex-col items-center justify-center gap-2 text-slate-200">
                <Camera className="w-8 h-8 opacity-75" />
                <div className="text-[11px] font-semibold">Live camera capture only</div>
                <div className="text-[10px] opacity-80 max-w-[230px]">
                  Capture a real-time photo using the live viewfinder or mobile rear camera.
                </div>
              </div>
            )}
          </div>

          <div className="p-2.5 flex flex-col gap-2" style={{ backgroundColor: 'var(--bg-subtle)' }}>
            {cameraError && (
              <div
                className="px-2.5 py-1.5 rounded border text-[10px] flex items-start gap-1.5"
                style={{
                  backgroundColor: 'var(--status-warning-soft)',
                  borderColor: 'var(--status-warning)',
                  color: 'var(--status-warning)',
                }}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
            )}

            <input
              ref={nativeCameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={handleNativeCameraInput}
              className="hidden"
            />

            {isStreamActive ? (
              <div className="grid grid-cols-3 gap-2">
                <Button type="button" variant="success" onClick={captureFromVideo} disabled={isUploading} className="col-span-2 min-h-[42px]">
                  <Camera className="w-4 h-4" />
                  {isUploading ? 'Uploading...' : 'Snap & upload'}
                </Button>
                <Button type="button" variant="secondary" onClick={stopCameraStream} className="min-h-[42px]">
                  <VideoOff className="w-3.5 h-3.5" /> Stop
                </Button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <Button type="button" variant="primary" onClick={startLiveCamera} disabled={isUploading} className="min-h-[42px]">
                  {uploadedPhoto ? <RefreshCw className="w-3.5 h-3.5" /> : <Video className="w-3.5 h-3.5" />}
                  {isUploading ? 'Uploading...' : uploadedPhoto ? 'Retake live' : 'Live viewfinder'}
                </Button>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => nativeCameraInputRef.current?.click()}
                  disabled={isUploading}
                  className="min-h-[42px]"
                >
                  <Smartphone className="w-3.5 h-3.5" />
                  Mobile camera
                </Button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
