import { X } from 'lucide-react';

export function Modal({ titleId, title, subtitle, onClose, children, wide = false }) {
  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className={`bg-[#14161f] border border-white/15 rounded-3xl p-6 w-full ${
          wide ? 'max-w-3xl' : 'max-w-md'
        } max-h-[85vh] overflow-y-auto`}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <h2 id={titleId} className="text-2xl font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Schliessen"
            title="Schliessen"
            className="p-2 rounded-full bg-white/5 hover:bg-white/15 transition shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {subtitle ? <p className="text-base text-slate-400 mb-5">{subtitle}</p> : null}
        {children}
      </div>
    </div>
  );
}
