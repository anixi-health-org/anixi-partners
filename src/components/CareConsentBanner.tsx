export function CareConsentBanner() {
  return (
    <div role="note" className="rounded-xl border border-anixi-teal/30 bg-anixi-mint px-4 py-3 text-sm text-anixi-green">
      <p className="font-semibold">Shown only because the Warrior chose to share</p>
      <p className="mt-1">
        These members switched on care management in the Anixi app. They can switch it off at any time, and then they
        disappear from this list straight away. Every time you open this list or a member, it is recorded in the audit
        log. Use it only to offer help, never for underwriting, premium or cover decisions.
      </p>
    </div>
  );
}
