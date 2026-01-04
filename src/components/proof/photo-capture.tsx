'use client';

import { useState, useRef, useEffect } from 'react';
import { format } from 'date-fns';
import { Camera, Check, X, Loader2, ImagePlus } from 'lucide-react';
import { uploadPhoto, getOrCreatePhotoSession } from '@/lib/actions/photos';
import { PhotoSessionWithPhotos, PhotoView } from '@/lib/types';
import { isNative, takePhoto, base64ToFile } from '@/lib/native-bridge';

interface PhotoCaptureProps {
  currentWeek: number;
  sessions: PhotoSessionWithPhotos[];
}

const VIEWS: { id: PhotoView; label: string }[] = [
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'back', label: 'Back' },
];

export function PhotoCapture({ currentWeek, sessions }: PhotoCaptureProps) {
  const [uploading, setUploading] = useState<PhotoView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [activeView, setActiveView] = useState<PhotoView | null>(null);
  const [isNativeApp, setIsNativeApp] = useState(false);

  // Check if running in native app on client side
  useEffect(() => {
    setIsNativeApp(isNative());
  }, []);

  // Find current week's session
  const today = format(new Date(), 'yyyy-MM-dd');
  const currentSession = sessions.find(s => {
    const sessionDate = new Date(s.session_date);
    const todayDate = new Date(today);
    // Check if session is within the current week
    const diffDays = Math.abs(
      (todayDate.getTime() - sessionDate.getTime()) / (1000 * 60 * 60 * 24)
    );
    return diffDays <= 7;
  });

  const completedViews = new Set(
    currentSession?.photos.map(p => p.view) || []
  );

  const handleCaptureClick = (view: PhotoView) => {
    setActiveView(view);
    setError(null);
    fileInputRef.current?.click();
  };

  // Native camera capture
  const handleNativeCameraClick = async (view: PhotoView) => {
    setActiveView(view);
    setUploading(view);
    setError(null);

    try {
      const base64 = await takePhoto();
      if (!base64) {
        // User cancelled
        setUploading(null);
        setActiveView(null);
        return;
      }

      // Get or create session for today
      const session = await getOrCreatePhotoSession(today);
      if (!session) {
        throw new Error('Failed to create photo session');
      }

      // Convert base64 to File and upload
      const file = base64ToFile(base64, `${view}-${Date.now()}.jpg`, 'image/jpeg');
      const formData = new FormData();
      formData.append('photo', file);

      const result = await uploadPhoto(session.id, view, formData);

      if (!result.success) {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to capture photo');
    } finally {
      setUploading(null);
      setActiveView(null);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !activeView) return;

    setUploading(activeView);
    setError(null);

    try {
      // Get or create session for today
      const session = await getOrCreatePhotoSession(today);
      if (!session) {
        throw new Error('Failed to create photo session');
      }

      // Upload photo
      const formData = new FormData();
      formData.append('photo', file);

      const result = await uploadPhoto(session.id, activeView, formData);

      if (!result.success) {
        throw new Error(result.error || 'Upload failed');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to upload photo');
    } finally {
      setUploading(null);
      setActiveView(null);
      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-3">
      <h3 className="text-sm font-medium uppercase tracking-wide text-zinc-500">
        Week {currentWeek} Photos
      </h3>

      <div className="grid grid-cols-3 gap-3">
        {VIEWS.map(({ id, label }) => {
          const isCompleted = completedViews.has(id);
          const isUploading = uploading === id;

          return (
            <div key={id} className="flex flex-col gap-2">
              {/* Main capture button */}
              <button
                onClick={() => isNativeApp ? handleNativeCameraClick(id) : handleCaptureClick(id)}
                disabled={isUploading}
                className={`relative flex aspect-[3/4] flex-col items-center justify-center rounded-lg border-2 border-dashed tap-scale ${
                  isCompleted
                    ? 'border-sky-500/50 bg-sky-900/20'
                    : 'border-zinc-700 bg-zinc-900/30 card-interactive'
                }`}
              >
                {isUploading ? (
                  <Loader2 className="h-8 w-8 animate-spin text-zinc-400" />
                ) : isCompleted ? (
                  <Check className="h-8 w-8 text-sky-400" />
                ) : (
                  <Camera className="h-8 w-8 text-zinc-500" />
                )}
                <span
                  className={`mt-2 text-xs font-medium ${
                    isCompleted ? 'text-sky-400' : 'text-zinc-500'
                  }`}
                >
                  {label}
                </span>
                {isCompleted && (
                  <span className="absolute right-1 top-1 rounded-full bg-sky-500 p-0.5">
                    <Check className="h-3 w-3 text-white" />
                  </span>
                )}
              </button>

              {/* Native: show upload from gallery option */}
              {isNativeApp && !isCompleted && (
                <button
                  onClick={() => handleCaptureClick(id)}
                  disabled={isUploading}
                  className="flex items-center justify-center gap-1 rounded-lg border border-zinc-700 bg-zinc-900/30 px-2 py-1.5 text-xs text-zinc-400 tap-scale hover:bg-zinc-800/50"
                >
                  <ImagePlus className="h-3 w-3" />
                  Gallery
                </button>
              )}
            </div>
          );
        })}
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-red-800/50 bg-red-900/20 p-3">
          <X className="h-4 w-4 text-red-400" />
          <p className="text-sm text-red-400">{error}</p>
        </div>
      )}

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {completedViews.size === 3 && (
        <p className="text-center text-sm text-sky-400">
          All photos captured for this week!
        </p>
      )}
    </div>
  );
}
