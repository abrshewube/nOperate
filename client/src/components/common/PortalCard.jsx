function PortalCard({
  title,
  description,
  badge,
  accent,
  actionLabel,
  onClick,
}) {
  return (
    <article className="group relative flex flex-col justify-between overflow-hidden rounded-3xl border border-zinc-800/60 bg-gradient-to-br from-zinc-900/80 to-zinc-950/80 p-6 backdrop-blur-xl shadow-2xl shadow-black/40 transition-all duration-300 hover:-translate-y-1 hover:border-amber-500/40 hover:shadow-amber-500/20">
      <div className="absolute inset-0 bg-gradient-to-br from-amber-500/5 via-transparent to-orange-500/5 opacity-0 transition-opacity duration-500 group-hover:opacity-100"></div>
      <div className="relative space-y-4">
        <div
          className={`inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-xs font-semibold ${accent} border border-current/20`}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-current" />
          <span>{badge}</span>
        </div>
        <h2 className="text-xl font-bold text-zinc-50">{title}</h2>
        <p className="text-sm leading-relaxed text-zinc-300">{description}</p>
      </div>
      <button
        type="button"
        onClick={onClick}
        className="relative mt-6 inline-flex items-center justify-between rounded-xl bg-gradient-to-r from-amber-500/10 to-orange-500/10 border border-amber-500/20 px-5 py-2.5 text-sm font-semibold text-amber-300 transition-all duration-200 group-hover:from-amber-500 group-hover:to-orange-500 group-hover:text-white group-hover:shadow-lg group-hover:shadow-amber-500/30"
      >
        <span>{actionLabel}</span>
        <span className="ml-2 text-xs opacity-80">→</span>
      </button>
    </article>
  );
}

export default PortalCard;


