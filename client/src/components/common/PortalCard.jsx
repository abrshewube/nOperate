function PortalCard({
  title,
  description,
  badge,
  accent,
  actionLabel,
  onClick,
}) {
  return (
    <article className="group flex flex-col justify-between rounded-3xl border border-stone-800/80 bg-gradient-to-b from-stone-950/70 via-stone-900/70 to-stone-950/80 p-6 shadow-[0_18px_60px_rgba(0,0,0,0.55)] transition hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-[0_22px_80px_rgba(0,0,0,0.8)]">
      <div className="space-y-4">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-medium ${accent}`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span>{badge}</span>
        </div>
        <h2 className="text-xl font-semibold text-zinc-50">{title}</h2>
        <p className="text-sm leading-relaxed text-zinc-300">{description}</p>
      </div>
      <button
        type="button"
        onClick={onClick}
        className="mt-6 inline-flex items-center justify-between rounded-full bg-zinc-900/80 px-4 py-2 text-sm font-medium text-zinc-100 ring-1 ring-zinc-700/80 transition group-hover:bg-amber-500 group-hover:text-zinc-900 group-hover:ring-amber-400"
      >
        <span>{actionLabel}</span>
        <span className="ml-2 text-xs opacity-80">→</span>
      </button>
    </article>
  );
}

export default PortalCard;


