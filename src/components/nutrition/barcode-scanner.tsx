'use client';

import { useEffect, useRef, useState } from 'react';
import { X, Camera, Loader2 } from 'lucide-react';
import { Html5Qrcode } from 'html5-qrcode';

interface BarcodeScannerProps {
  onScan: (barcode: string) => void;
  onClose: () => void;
}

export function BarcodeScanner({ onScan, onClose }: BarcodeScannerProps) {
  const [isInitializing, setIsInitializing] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let mounted = true;

    async function startScanner() {
      if (!containerRef.current) return;

      try {
        const scanner = new Html5Qrcode('barcode-scanner');
        scannerRef.current = scanner;

        await scanner.start(
          { facingMode: 'environment' }, // Use back camera
          {
            fps: 10,
            qrbox: { width: 250, height: 150 },
            aspectRatio: 1.5,
          },
          (decodedText) => {
            // Stop scanning on successful read
            scanner.stop().then(() => {
              if (mounted) {
                onScan(decodedText);
              }
            });
          },
          () => {
            // Ignore scan failures (expected while scanning)
          }
        );

        if (mounted) {
          setIsInitializing(false);
        }
      } catch (err) {
        console.error('Error starting barcode scanner:', err);
        if (mounted) {
          setError('Could not access camera. Please check permissions.');
          setIsInitializing(false);
        }
      }
    }

    startScanner();

    return () => {
      mounted = false;
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {
          // Scanner might already be stopped
        });
      }
    };
  }, [onScan]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black">
      {/* Header */}
      <div className="flex items-center justify-between p-4 bg-black/80">
        <div className="flex items-center gap-2 text-white">
          <Camera className="h-5 w-5" />
          <span className="font-medium">Scan Barcode</span>
        </div>
        <button
          onClick={onClose}
          className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800 text-white hover:bg-zinc-700"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Scanner Area */}
      <div className="flex-1 flex flex-col items-center justify-center relative">
        {isInitializing && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-10">
            <Loader2 className="h-8 w-8 animate-spin text-sky-400 mb-4" />
            <p className="text-zinc-400">Starting camera...</p>
          </div>
        )}

        {error && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-black z-10 p-8 text-center">
            <p className="text-red-400 mb-4">{error}</p>
            <button
              onClick={onClose}
              className="px-4 py-2 bg-zinc-800 text-white rounded-lg hover:bg-zinc-700"
            >
              Go Back
            </button>
          </div>
        )}

        <div
          id="barcode-scanner"
          ref={containerRef}
          className="w-full max-w-md"
          style={{ maxHeight: '60vh' }}
        />

        {/* Scanning instructions */}
        {!isInitializing && !error && (
          <div className="absolute bottom-8 left-0 right-0 text-center">
            <p className="text-zinc-400 text-sm">
              Point camera at barcode
            </p>
          </div>
        )}
      </div>

      {/* Manual entry fallback */}
      <div className="p-4 bg-zinc-900">
        <button
          onClick={() => {
            const barcode = prompt('Enter barcode manually:');
            if (barcode) {
              if (scannerRef.current) {
                scannerRef.current.stop().catch(() => {});
              }
              onScan(barcode);
            }
          }}
          className="w-full py-3 text-center text-sm text-zinc-400 hover:text-white"
        >
          Enter barcode manually
        </button>
      </div>
    </div>
  );
}
