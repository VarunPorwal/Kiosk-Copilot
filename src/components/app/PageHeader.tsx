export function PageHeader({ hi, en, sub, children }: { hi: string; en: string; sub?: string; children?: React.ReactNode }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 px-4 pb-6 pt-6 sm:px-8 sm:pt-8">
      <div>
        <h1 className="font-display text-[34px] sm:text-[44px]">
          <span className="hindi font-[500]" style={{ fontFamily: "var(--font-serif)" }}>
            {hi}
          </span>{" "}
          <span className="italic text-ink-muted">{en}</span>
        </h1>
        {sub && <p className="mt-2 max-w-2xl text-[14px] text-ink-muted">{sub}</p>}
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </header>
  );
}

export function EmptyState({ icon, title, body, children }: { icon: React.ReactNode; title: string; body: string; children?: React.ReactNode }) {
  return (
    <div className="mx-8 grid place-items-center rounded-[20px] border border-dashed border-line-strong bg-surface/60 px-6 py-16 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">{icon}</div>
      <p className="text-[16px] font-semibold">{title}</p>
      <p className="mt-1 max-w-md text-[13.5px] text-ink-muted">{body}</p>
      {children && <div className="mt-5 flex gap-2">{children}</div>}
    </div>
  );
}
