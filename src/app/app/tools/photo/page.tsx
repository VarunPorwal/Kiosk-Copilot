"use client";
import { useEffect, useState } from "react";
import { Download, ImageUp } from "lucide-react";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";

const PRESETS = [
  { id: "photo", label: "Passport photo", hi: "फोटो", w: 350, h: 450, minKb: 20, maxKb: 50 },
  { id: "sign", label: "Signature", hi: "हस्ताक्षर", w: 300, h: 100, minKb: 10, maxKb: 20 },
  { id: "doc", label: "Document scan", hi: "दस्तावेज़", w: 1240, h: 1754, minKb: 100, maxKb: 300 },
];

async function encode(canvas: HTMLCanvasElement, q: number): Promise<Blob> {
  return new Promise((res) => canvas.toBlob((b) => res(b!), "image/jpeg", q));
}

/** Centre-crops to the target ratio, resizes, then binary-searches JPEG quality into the KB range. */
async function format(file: File, p: (typeof PRESETS)[number]) {
  const bmp = await createImageBitmap(file);
  const target = p.w / p.h;
  let sw = bmp.width;
  let sh = bmp.height;
  if (sw / sh > target) sw = sh * target;
  else sh = sw / target;
  const sx = (bmp.width - sw) / 2;
  const sy = (bmp.height - sh) / 2;
  const c = document.createElement("canvas");
  c.width = p.w;
  c.height = p.h;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, p.w, p.h);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, p.w, p.h);
  if (p.id === "sign") {
    // Boost contrast for signatures: near-white becomes pure white.
    const img = ctx.getImageData(0, 0, p.w, p.h);
    for (let i = 0; i < img.data.length; i += 4) {
      const l = 0.3 * img.data[i] + 0.59 * img.data[i + 1] + 0.11 * img.data[i + 2];
      const v = l > 170 ? 255 : Math.max(0, l - 40);
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
    }
    ctx.putImageData(img, 0, 0);
  }
  let lo = 0.3;
  let hi = 0.95;
  let best = await encode(c, hi);
  for (let i = 0; i < 8; i++) {
    const mid = (lo + hi) / 2;
    const b = await encode(c, mid);
    if (b.size / 1024 > p.maxKb) hi = mid;
    else {
      best = b;
      lo = mid;
    }
  }
  if (best.size / 1024 > p.maxKb) best = await encode(c, 0.3);
  return { blob: best, kb: Math.round((best.size / 1024) * 10) / 10, original: Math.round(file.size / 1024) };
}

export default function PhotoToolPage() {
  const [preset, setPreset] = useState(PRESETS[0]);
  const [file, setFile] = useState<File | null>(null);
  const [out, setOut] = useState<{ url: string; kb: number; original: number; src: string } | null>(null);

  useEffect(() => {
    if (!file) return;
    let alive = true;
    void format(file, preset).then((r) => {
      if (!alive) return;
      setOut((prev) => {
        if (prev) {
          URL.revokeObjectURL(prev.url);
          URL.revokeObjectURL(prev.src);
        }
        return { url: URL.createObjectURL(r.blob), kb: r.kb, original: r.original, src: URL.createObjectURL(file) };
      });
    });
    return () => {
      alive = false;
    };
  }, [file, preset]);

  const ok = out && out.kb <= preset.maxKb && out.kb >= preset.minKb * 0.5;

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="फोटो" en="Photo & signature" sub="Drop a phone photo. It is cropped, resized and compressed to the portal's exact limits in your browser — nothing is uploaded." />
      <div className="px-8">
        <div className="mb-5 flex flex-wrap gap-2">
          {PRESETS.map((p) => (
            <button key={p.id} onClick={() => setPreset(p)} className={cn("rounded-full border px-4 py-2 text-[13px]", p.id === preset.id ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink-muted hover:text-ink")}>
              <span className="hindi">{p.hi}</span> · {p.label} · {p.w}×{p.h} · {p.minKb}–{p.maxKb} KB
            </button>
          ))}
        </div>
        <label
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const f = e.dataTransfer.files[0];
            if (f) setFile(f);
          }}
          className="flex cursor-pointer flex-col items-center justify-center rounded-[20px] border-2 border-dashed border-line-strong bg-surface py-10 text-center hover:border-brand/50"
        >
          <ImageUp className="mb-2 text-ink-faint" />
          <span className="text-[14px] font-medium">Drop a photo or click to choose</span>
          <span className="text-[12px] text-ink-muted">JPEG, PNG or HEIC from any phone</span>
          <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && setFile(e.target.files[0])} />
        </label>

        {out && (
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-[16px] border border-line bg-surface p-4">
              <p className="mb-2 text-[12.5px] text-ink-muted">Before · {out.original} KB</p>
              <img src={out.src} alt="Original" className="max-h-80 w-full rounded-lg object-contain" />
            </div>
            <div className="rounded-[16px] border border-line bg-surface p-4">
              <p className="mb-2 flex items-center gap-2 text-[12.5px]">
                <span className="text-ink-muted">
                  After · {preset.w}×{preset.h} · {out.kb} KB
                </span>
                <span className={cn("rounded-full px-2 py-0.5 font-medium", ok ? "bg-ok-soft text-ok" : "bg-warn-soft text-warn")}>{ok ? "Within portal limits" : "Check size"}</span>
              </p>
              <img src={out.url} alt="Formatted" className="max-h-80 w-full rounded-lg object-contain" />
              <a href={out.url} download={`${preset.id}-${preset.w}x${preset.h}.jpg`}>
                <Button variant="primary" className="mt-3">
                  <Download size={16} /> Download for upload
                </Button>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
