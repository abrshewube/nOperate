import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import jsQR from 'jsqr';
import { useAuth } from '../../hooks/useAuth.js';

function QrScanPage() {
  const { user, restaurant } = useAuth();
  const navigate = useNavigate();
  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const [error, setError] = useState('');
  const [scanning, setScanning] = useState(true);

  useEffect(() => {
    let stream;
    let animationFrameId;

    async function startCamera() {
      try {
        setError('');
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment' },
        });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
          tick();
        }
      } catch (err) {
        setError(
          'Could not access camera. Please allow camera access in your browser settings.',
        );
        setScanning(false);
      }
    }

    function tick() {
      if (!scanning) return;
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (video && canvas && video.readyState === video.HAVE_ENOUGH_DATA) {
        const width = video.videoWidth;
        const height = video.videoHeight;
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(video, 0, 0, width, height);
        const imageData = ctx.getImageData(0, 0, width, height);
        const code = jsQR(imageData.data, width, height);
        if (code && code.data) {
          setScanning(false);
          // Try to navigate if it is our app URL or relative path
          let url = code.data.trim();
          try {
            const currentOrigin = window.location.origin;
            if (url.startsWith(currentOrigin)) {
              url = url.slice(currentOrigin.length);
            }
            if (url.startsWith('/qr/task/')) {
              navigate(url, { replace: true });
            } else {
              window.location.href = code.data;
            }
          } catch {
            window.location.href = code.data;
          }
          return;
        }
      }
      animationFrameId = requestAnimationFrame(tick);
    }

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      startCamera();
    } else {
      setError('Camera access is not supported in this browser.');
      setScanning(false);
    }

    return () => {
      setScanning(false);
      if (animationFrameId) cancelAnimationFrame(animationFrameId);
      if (stream) {
        stream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [navigate, scanning]);

  return (
    <section className="space-y-4 sm:space-y-6 lg:space-y-8">
      <header className="space-y-2">
        <div className="flex items-center gap-2">
          <div className="h-1.5 w-10 rounded-full bg-amber-500"></div>
          <p className="text-xs font-bold uppercase tracking-wider text-gray-600">
            QR Station Scanner
          </p>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-gray-900">
          Scan Checklist QR Code
        </h1>
        <p className="text-sm sm:text-base text-gray-700">
          Hold your camera over the QR code at your station to open the checklist item
          for <span className="font-semibold text-gray-900">{user?.role}</span>.
        </p>
        {restaurant?.name && (
          <p className="text-xs text-gray-500">
            Restaurant: <span className="font-semibold text-gray-900">{restaurant.name}</span>
          </p>
        )}
      </header>

      <section className="rounded-3xl border-2 border-gray-200 bg-white p-4 sm:p-6 shadow-lg space-y-4">
        <div className="aspect-square max-w-sm mx-auto rounded-2xl border-2 border-gray-200 overflow-hidden bg-black relative">
          <video
            ref={videoRef}
            className="h-full w-full object-cover"
            muted
            playsInline
          />
          <canvas ref={canvasRef} className="hidden" />
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-40 w-40 border-2 border-amber-400 rounded-2xl shadow-[0_0_0_1px_rgba(0,0,0,0.1)]" />
          </div>
        </div>

        {scanning && !error && (
          <p className="text-xs text-center text-gray-600">
            Align the QR code within the square. Scanning will happen automatically.
          </p>
        )}

        {error && (
          <div className="rounded-xl border-2 border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
            {error}
          </div>
        )}
      </section>
    </section>
  );
}

export default QrScanPage;


