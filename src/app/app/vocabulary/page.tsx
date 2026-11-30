"use client";
import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { BookOpen, Plus, X } from "lucide-react";
import { addVocab, listVocab, removeVocab, type VocabRow } from "@/lib/db";
import { PageHeader } from "@/components/app/PageHeader";
import { Button } from "@/components/ui";

const STARTERS = ["Ashta", "Sehore", "Ichhawar", "Budhni", "Nasrullaganj", "Rehti", "Bhopal", "Malviya", "Bairagi", "Sondhiya", "Kushwaha", "Lodhi"];

export default function VocabularyPage() {
  const [words, setWords] = useState<VocabRow[]>([]);
  const [draft, setDraft] = useState("");
  const load = () => listVocab().then(setWords);
  useEffect(() => {
    void load();
  }, []);

  async function add(w: string) {
    await addVocab(w);
    setDraft("");
    void load();
  }

  return (
    <div className="h-full overflow-y-auto pb-16 scrollbar-thin">
      <PageHeader hi="शब्द" en="Counter vocabulary" sub="Teach the copilot local words once — village names, bank branches, surnames. They are used as hints when understanding speech and to snap fuzzy matches." />
      <div className="mx-8 max-w-3xl">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (draft.trim()) void add(draft);
          }}
          className="flex gap-2"
        >
          <input value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Add a word, e.g. Nasrullaganj" className="h-11 flex-1 rounded-full border border-line-strong bg-surface px-4 text-[15px] outline-none focus:border-brand" />
          <Button variant="primary" size="lg" type="submit">
            <Plus size={16} /> Add
          </Button>
        </form>

        <div className="mt-6 flex flex-wrap gap-2">
          <AnimatePresence>
            {words.map((w) => (
              <motion.span key={w.word} layout initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }} className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface py-1.5 pl-3.5 pr-1.5 text-[14px]">
                {w.word}
                <button onClick={async () => { await removeVocab(w.word); void load(); }} className="rounded-full p-1 text-ink-faint hover:bg-surface-2 hover:text-ink" aria-label={`Remove ${w.word}`}>
                  <X size={13} />
                </button>
              </motion.span>
            ))}
          </AnimatePresence>
          {words.length === 0 && (
            <div className="w-full rounded-[16px] border border-dashed border-line-strong p-6 text-center text-[13.5px] text-ink-muted">
              <BookOpen className="mx-auto mb-2 text-ink-faint" size={20} />
              No words yet.{" "}
              <button className="text-brand underline" onClick={async () => { for (const w of STARTERS) await addVocab(w); void load(); }}>
                Add Sehore district starter list
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
