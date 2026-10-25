import type { OrgKind } from '../../services/types';
import { getPartnerJoinConfig } from '../../lib/partnerJoinConfig';

export function PartnerKindHint({ kind }: { kind: OrgKind }) {
  const hint = getPartnerJoinConfig(kind).joinPageHint;
  return (
    <div className="mt-4 rounded-xl border border-anixi-green/20 bg-anixi-green/[0.04] px-4 py-3.5">
      <p className="flex items-center gap-2 text-sm font-semibold text-anixi-green">
        <svg aria-hidden className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
        {hint.title}
      </p>
      <ol className="mt-2 space-y-1 pl-6 text-sm text-gray-600 [list-style:decimal]">
        {hint.steps.map((step) => (
          <li key={step}>{step}</li>
        ))}
      </ol>
      <p className="mt-2 text-xs text-gray-500">{hint.detail}</p>
    </div>
  );
}

export function PartnerPathPreview({ kind }: { kind: OrgKind }) {
  const config = getPartnerJoinConfig(kind);
  return (
    <div className="mb-5 rounded-xl border border-[#e8eeec] bg-[#fafcfb] px-4 py-3.5">
      <p className="text-xs font-semibold uppercase tracking-wide text-[#65758b]">What happens next</p>
      <ul className="mt-2.5 space-y-2">
        {config.nextSteps.map((step, index) => (
          <li key={step} className="flex items-start gap-2.5 text-sm text-[#344256]">
            <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-anixi-green/10 text-[11px] font-bold text-anixi-green">
              {index + 1}
            </span>
            <span className="leading-snug">{step}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
