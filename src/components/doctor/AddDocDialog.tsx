"use client";
import { useState } from "react";
import { Camera, Keyboard, Loader2 } from "lucide-react";
import { Button, Dialog } from "../ui";
import { DOCS, DOC_FIELDS, DOC_KINDS, FIELD_LABEL, type DocField, type DocKind } from "@/core/doctor/documents";
import type { FamilyDoc } from "@/core/doctor/diagnose";
import { readDocument } from "@/lib/api";
import { cn } from "@/lib/cn";

/** Vision returns recipe-field keys; map them onto Document Doctor fields. */
function fromVision(kind: DocKind, f: Record<string, { value: string }>): Partial<Record<DocField, string>> {
  const out: Partial<Record<DocField, string>> = {};
  const name = kind === "passbook" ? f.accountHolderName?.value ?? f.name?.value : f.name?.value ?? f.accountHolderName?.value;
  if (name) out.name = name;
  if (f.fatherName?.value) out.fatherName = f.fatherName.value;
  if (f.dob?.value) out.dob = f.dob.value;
  if (f.gender?.value) out.gender = f.gender.value;
  const place = [f.village?.value, f.district?.value].filter(Boolean).join(", ");
  if (place) out.village = place;
  if (f.pin?.value) out.pin = f.pin.value;
  return out;
}

async function toBase64Jpeg(file: File): Promise<string> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1600 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * scale);
  c.height = Math.round(bmp.height * scale);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  return c.toDataURL("image/jpeg", 0.85).split(",")[1];
}

export function AddDocDialog({ open, onOpenChange, onAdd }: { open: boolean; onOpenChange: (v: boolean) => void; onAdd: (d: FamilyDoc) => void }) {
  const [kind, setKind] = useState<DocKind>("passbook");
  const [mode, setMode] = useState<"photo" | "manual">("photo");
  const [values, setValues] = useState<Partial<Record<DocField, string>>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fromPhoto, setFromPhoto] = useState(false);

  const reset = () => {
    setValues({});
    setError(null);
    setBusy(false);
    setFromPhoto(false);
  };

  async function onPhoto(file: File) {
    setBusy(true);
    setError(null);
    const res = await readDocument(await toBase64Jpeg(file), DOCS[kind].label.en, "old-age-pension");
    setBusy(false);
    if (!res || !Object.keys(res.fields).length) {
      setError("Couldn't read this photo automatically — type the values below.");
      setMode("manual");
      return;
    }
    setValues(fromVision(kind, res.fields));
    setFromPhoto(true);
    setMode("manual"); // show what was read so the operator can check it before adding
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }} title="Add a document" description="Photograph it, or type what's printed. Values stay on this PC." className="w-[min(94vw,560px)]">
      <label className="mb-1 block text-[12.5px] font-medium text-ink-muted">Document</label>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {DOC_KINDS.filter((k) => k !== "aadhaar").map((k) => (
          <button key={k} onClick={() => setKind(k)} className={cn("hindi rounded-full border px-3 py-1.5 text-[12.5px] transition-colors", k === kind ? "border-ink bg-ink text-paper" : "border-line-strong bg-surface text-ink-muted hover:text-ink")}>
            {DOCS[k].label.hi}
          </button>
        ))}
      </div>

      <div className="mb-4 flex rounded-full border border-line bg-surface-2 p-1">
        {(["photo", "manual"] as const).map((m) => (
          <button key={m} onClick={() => setMode(m)} className={cn("flex-1 rounded-full py-1.5 text-[13px] font-medium", mode === m ? "bg-surface shadow-sm" : "text-ink-muted")}>
            {m === "photo" ? "Photo" : "Type / check values"}
          </button>
        ))}
      </div>

      {mode === "photo" ? (
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[16px] border-2 border-dashed border-line-strong bg-surface-2/60 py-10 text-center hover:border-brand/50">
          {busy ? <Loader2 className="animate-spin text-brand" /> : <Camera className="text-ink-faint" />}
          <span className="text-[14px] font-medium">{busy ? "Reading the document…" : `Photo of ${DOCS[kind].label.en}`}</span>
          <span className="text-[12px] text-ink-muted">Read with the configured AI engine</span>
          <input type="file" accept="image/*" capture="environment" className="hidden" disabled={busy} onChange={(e) => e.target.files?.[0] && void onPhoto(e.target.files[0])} />
        </label>
      ) : (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {DOC_FIELDS.filter((f) => DOCS[kind].carries.includes(f)).map((f) => (
            <label key={f} className="block">
              <span className="hindi mb-1 block text-[12px] text-ink-muted">
                {FIELD_LABEL[f].hi} · {FIELD_LABEL[f].en}
              </span>
              <input
                value={values[f] ?? ""}
                onChange={(e) => setValues((v) => ({ ...v, [f]: e.target.value }))}
                onKeyDown={(e) => e.stopPropagation()}
                placeholder={f === "dob" ? "YYYY-MM-DD or YYYY" : f === "gender" ? "F / M" : ""}
                className="h-10 w-full rounded-[10px] border border-line-strong bg-surface px-3 text-[14px] outline-none focus:border-brand"
              />
            </label>
          ))}
        </div>
      )}
      {error && <p className="mt-3 rounded-lg bg-warn-soft px-3 py-2 text-[13px]">{error}</p>}

      <div className="mt-5 flex justify-end gap-2">
        <Button onClick={() => onOpenChange(false)}>Cancel</Button>
        <Button
          variant="primary"
          disabled={!Object.values(values).some((v) => v?.trim())}
          onClick={() => {
            onAdd({ id: crypto.randomUUID(), kind, values, source: fromPhoto ? "photo" : "manual" });
            onOpenChange(false);
            reset();
          }}
        >
          <Keyboard size={15} /> Add document
        </Button>
      </div>
    </Dialog>
  );
}
