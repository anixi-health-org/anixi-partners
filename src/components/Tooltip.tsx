import { useId, useState, type ReactNode } from 'react';

/** Keyboard and pointer accessible tooltip: focus or hover the trigger to read it. */
export function InfoTip({ text, children, label = 'More information' }: { text: string; children?: ReactNode; label?: string }) {
  const id = useId();
  const [open, setOpen] = useState(false);
  return (
    <span className="relative inline-flex items-center">
      <button
        type="button"
        aria-label={children ? undefined : label}
        aria-describedby={id}
        className="inline-flex items-center gap-1 rounded-md text-left focus-visible:ring-2"
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onClick={() => setOpen((value) => !value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') setOpen(false);
        }}
      >
        {children}
        <span
          aria-hidden="true"
          className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-anixi-muted/50 text-[10px] font-semibold text-anixi-muted"
        >
          i
        </span>
      </button>
      <span
        id={id}
        role="tooltip"
        className={`absolute left-0 top-full z-30 mt-2 w-64 rounded-lg bg-anixi-green px-3 py-2 text-xs font-normal leading-relaxed text-white shadow-elevated ${
          open ? 'block' : 'hidden'
        }`}
      >
        {text}
      </span>
    </span>
  );
}
