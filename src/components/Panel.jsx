export function Panel({ title, icon: Icon, extra, children, className = '', label }) {
  return (
    <section
      aria-label={label || title}
      className={`bg-white/[0.05] border border-white/10 rounded-3xl p-3 min-w-0 min-h-0 h-full flex flex-col overflow-hidden ${className}`}
    >
      <div className="flex items-center gap-2 text-sm uppercase tracking-wider text-slate-400 mb-2.5 shrink-0">
        {Icon ? <Icon className="w-4 h-4 shrink-0" aria-hidden="true" /> : null}
        <span className="truncate">{title}</span>
        {extra ? <div className="ml-auto shrink-0 normal-case tracking-normal">{extra}</div> : null}
      </div>
      <div className="min-h-0 flex-1 flex flex-col">{children}</div>
    </section>
  );
}
