export const NO_UNDERWRITING_TEXT =
  'This data may not be used for underwriting, premium, cover or employment decisions. ' +
  'That is a condition of your data processing agreement with Anixi Health.';

export function NoUnderwritingNotice() {
  return (
    <div role="note" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
      <p className="font-semibold">Not for underwriting</p>
      <p className="mt-1">{NO_UNDERWRITING_TEXT}</p>
    </div>
  );
}
