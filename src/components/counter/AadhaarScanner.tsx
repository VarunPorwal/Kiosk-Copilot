"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, ImageUp, Sparkles } from "lucide-react";
import { Button, Dialog } from "../ui";
import { decodeSecureQr, encodeSyntheticQr, DEMO_AADHAAR, type AadhaarIdentity } from "@/core/aadhaar/secureQr";

export function AadhaarScanner({ open, onOpenChange, onIdentity }: { open: boolean; onOpenChange: (v: boolean) => void; onIdentity: (id: AadhaarIdentity, demo: boolean) => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [camOn, setCamOn] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stopCam = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamOn(false);
  }, []);

  useEffect(() => {
    if (!open) stopCam();
  }, [open, stopCam]);

  const handlePayload = useCallback(
    (data: string) => {
      try {
        const id = decodeSecureQr(data);
        stopCam();
        onIdentity(id, false);
        onOpenChange(false);
        return true;
      } catch {
        setError("यह आधार का Secure QR नहीं लगता — कार्ड के पीछे वाला बड़ा QR स्कैन करें");
        return false;
      }
    },
    [onIdentity, onOpenChange, stopCam],
  );

  async function startCam() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } } });
      streamRef.current = stream;
      setCamOn(true);
      const v = videoRef.current!;
      v.srcObject = stream;
      await v.play();
      const c = canvasRef.current!;
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      const tick = () => {
        if (!streamRef.current) return;
        if (v.readyState === v.HAVE_ENOUGH_DATA) {
          c.width = v.videoWidth;
          c.height = v.videoHeight;
          ctx.drawImage(v, 0, 0);
          const img = ctx.getImageData(0, 0, c.width, c.height);
          const code = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
          if (code?.data && /^\d{50,}$/.test(code.data) && handlePayload(code.data)) return;
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    } catch {
      setError("कैमरा नहीं खुला — इमेज अपलोड करें या डेमो कार्ड चुनें");
    }
  }

  async function onFile(file: File) {
    setError(null);
    const bmp = await createImageBitmap(file);
    const c = document.createElement("canvas");
    const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
    c.width = bmp.width * scale;
    c.height = bmp.height * scale;
    const ctx = c.getContext("2d")!;
    ctx.drawImage(bmp, 0, 0, c.width, c.height);
    const img = ctx.getImageData(0, 0, c.width, c.height);
    const code = jsQR(img.data, img.width, img.height);
    if (!code?.data) return setError("इमेज में QR नहीं मिला — साफ़ फोटो लें");
    handlePayload(code.data);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title="Scan Aadhaar Secure QR" description="Name, date of birth, gender and address are read from the QR and used as the source of truth. Only the last 4 digits of Aadhaar are kept.">
      <div className="relative aspect-video overflow-hidden rounded-[14px] border border-line bg-surface-2">
        <video ref={videoRef} className={camOn ? "h-full w-full object-cover" : "hidden"} muted playsInline />
        <canvas ref={canvasRef} className="hidden" />
        {camOn ? (
          <div className="pointer-events-none absolute inset-8 rounded-xl border-2 border-white/80 shadow-[0_0_0_9999px_rgba(0,0,0,0.25)]" />
        ) : (
          <div className="grid h-full place-items-center p-6 text-center">
            <div>
              <Camera className="mx-auto mb-2 text-ink-faint" />
              <p className="hindi text-[14px] text-ink-muted">आधार कार्ड के पीछे का QR कैमरे के सामने रखें</p>
            </div>
          </div>
        )}
      </div>
      {error && <p className="hindi mt-3 rounded-lg bg-bad-soft px-3 py-2 text-[13px] text-bad">{error}</p>}
      <div className="mt-4 flex flex-wrap gap-2">
        {!camOn ? (
          <Button variant="primary" onClick={startCam}>
            <Camera size={16} /> Start camera
          </Button>
        ) : (
          <Button onClick={stopCam}>Stop camera</Button>
        )}
        <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line-strong bg-surface px-4 text-[14px] font-medium hover:bg-surface-2">
          <ImageUp size={16} /> Upload photo
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onFile(e.target.files[0])} />
        </label>
        <Button
          variant="ghost"
          className="ml-auto"
          onClick={() => {
            const id = decodeSecureQr(encodeSyntheticQr(DEMO_AADHAAR));
            stopCam();
            onIdentity(id, true);
            onOpenChange(false);
          }}
        >
          <Sparkles size={16} /> Demo card (synthetic)
        </Button>
      </div>
      <p className="mt-3 text-[11.5px] text-ink-faint">Signature verification against UIDAI&apos;s certificate is on the roadmap; the demo card is synthetic test data, not a real Aadhaar.</p>
    </Dialog>
  );
}
