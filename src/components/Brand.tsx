export function Brand({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <svg aria-hidden="true" viewBox="0 0 32 32" className="h-8 w-8 shrink-0">
        <rect width="32" height="32" rx="8" fill="#427160" />
        <path d="M16 7l7 18h-3.4l-1.4-3.9h-4.5L12.3 25H9z" fill="#F3F6EA" />
      </svg>
      <span className="leading-tight">
        <span className="block text-base font-semibold text-anixi-green">Anixi</span>
        {compact ? null : <span className="block text-xs font-medium text-anixi-muted">for Partners</span>}
      </span>
    </span>
  );
}
