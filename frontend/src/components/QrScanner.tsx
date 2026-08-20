import { useEffect, useRef } from 'react';
import { Html5Qrcode } from 'html5-qrcode';

interface QrScannerProps {
  onScan: (decodedText: string) => void;
  onError?: (error: string) => void;
  className?: string;
}

export function QrScanner({ onScan, onError, className }: QrScannerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const stoppedRef = useRef(false);

  useEffect(() => {
    if (!containerRef.current) return;
    const id = `qr-scanner-${Math.random().toString(36).slice(2, 8)}`;
    containerRef.current.id = id;

    const scanner = new Html5Qrcode(id);
    scannerRef.current = scanner;
    stoppedRef.current = false;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 250, height: 250 }, aspectRatio: 1.0 },
        (decodedText) => {
          if (stoppedRef.current) return;
          stoppedRef.current = true;
          try { scanner.stop(); } catch { /* already stopped */ }
          onScan(decodedText);
        },
        () => {}
      )
      .catch((err) => {
        onError?.(typeof err === 'string' ? err : 'Camera access denied or unavailable');
      });

    return () => {
      stoppedRef.current = true;
      try { scanner.stop(); } catch { /* already stopped */ }
      try { scanner.clear(); } catch { /* already cleared */ }
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className={className}>
      <div ref={containerRef} className="w-full rounded-xl overflow-hidden" />
    </div>
  );
}
