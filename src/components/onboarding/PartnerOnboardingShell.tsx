import type { ReactNode } from 'react';
import { useAuth } from '../../auth/useAuth';
import { SignOutButton } from '../auth/SignOutButton';
import { AnixiLogo } from '../AnixiLogo';
import { PARTNER_APPLY_STEPS } from './partnerApplySteps';

const contentWidth = 'max-w-2xl';

export function PartnerOnboardingShell({
  currentStep,
  title,
  subtitle,
  onBack,
  backLabel = 'Back',
  applicationComplete = false,
  children,
}: {
  currentStep: number;
  title: string;
  subtitle?: string;
  onBack?: () => void;
  backLabel?: string;
  /** All wizard steps done — e.g. post-submit status page. */
  applicationComplete?: boolean;
  children: ReactNode;
}) {
  const total = PARTNER_APPLY_STEPS.length;
  const progress = applicationComplete ? 100 : Math.round(((currentStep - 1) / total) * 100);
  const progressWidth = applicationComplete
    ? 100
    : Math.max(8, ((currentStep - 0.5) / total) * 100);
  const stepLabel = applicationComplete ? 'Submitted' : `Step ${currentStep} of ${total}`;

  return (
    <div className="flex min-h-dvh flex-col bg-[#f4f7f5]">
      <header className="sticky top-0 z-30 border-b border-[#e1e7ef] bg-white shadow-sm">
        <div className="mx-auto flex max-w-[1400px] items-center gap-4 px-4 py-3 sm:px-6 lg:px-8">
          <AnixiLogo variant="header" subtitle="Partners" linkTo="/" />
          <div className="hidden min-w-0 flex-1 sm:block">
            <div className="flex items-center justify-between text-xs font-medium text-[#65758b]">
              <span>{stepLabel}</span>
              <span>{progress}%</span>
            </div>
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e8eeec]">
              <div
                className="h-full rounded-full bg-anixi-green transition-all duration-300"
                style={{ width: `${progressWidth}%` }}
              />
            </div>
          </div>
          <SignedInHeaderActions />
        </div>
        <div className="border-t border-[#eef2f6] px-4 py-2.5 sm:hidden">
          <div className="flex items-center justify-between text-xs font-medium text-[#65758b]">
            <span>{stepLabel}</span>
            <span>{progress}%</span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-[#e8eeec]">
            <div className="h-full rounded-full bg-anixi-green transition-all" style={{ width: `${progressWidth}%` }} />
          </div>
        </div>
      </header>

      <div className="mx-auto flex w-full max-w-[1400px] flex-1 gap-0 lg:gap-10 lg:px-8 lg:py-8">
        <aside className="hidden w-[240px] shrink-0 lg:block xl:w-[260px]">
          <div className="sticky top-[72px] rounded-2xl border border-[#e1e7ef] bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wide text-anixi-green">Partner application</p>
            <ol className="mt-4 space-y-3">
              {PARTNER_APPLY_STEPS.map((step, index) => {
                const stepNumber = index + 1;
                const isComplete = applicationComplete || stepNumber < currentStep;
                const isCurrent = !applicationComplete && stepNumber === currentStep;
                return (
                  <li key={step.id} className="flex gap-3">
                    <span
                      className={[
                        'flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-bold',
                        isCurrent
                          ? 'bg-anixi-green text-white'
                          : isComplete
                            ? 'bg-anixi-green/15 text-anixi-green'
                            : 'bg-[#f1f5f3] text-[#94a3b8]',
                      ].join(' ')}
                    >
                      {isComplete ? '✓' : stepNumber}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className={`text-sm font-semibold ${isCurrent ? 'text-[#344256]' : 'text-[#65758b]'}`}>
                        {step.label}
                      </p>
                      <p className="text-xs leading-snug text-[#94a3b8]">{step.description}</p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-0 lg:py-0">
          <div className="mb-5 flex gap-2 overflow-x-auto lg:hidden">
            {PARTNER_APPLY_STEPS.map((step, index) => {
              const stepNumber = index + 1;
              const isComplete = applicationComplete || stepNumber < currentStep;
              const isCurrent = !applicationComplete && stepNumber === currentStep;
              return (
                <div
                  key={step.id}
                  className={[
                    'flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium',
                    isCurrent
                      ? 'bg-anixi-green text-white'
                      : isComplete
                        ? 'bg-anixi-green/10 text-anixi-green'
                        : 'bg-white text-[#94a3b8] ring-1 ring-[#e1e7ef]',
                  ].join(' ')}
                >
                  {step.shortLabel}
                </div>
              );
            })}
          </div>

          <div className={`mx-auto w-full ${contentWidth} lg:mx-0`}>
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-anixi-green">Partner application</p>
                <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-[#344256]">{title}</h1>
                {subtitle ? <p className="mt-2 text-sm leading-relaxed text-[#65758b]">{subtitle}</p> : null}
              </div>
              {onBack ? (
                <button
                  type="button"
                  onClick={onBack}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl border-2 border-[#344256] bg-white px-5 py-2.5 text-sm font-semibold text-[#344256] shadow-sm hover:bg-[#f8fafc]"
                >
                  ← {backLabel}
                </button>
              ) : null}
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}

export function OnboardingPanel({ children }: { children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-[#e1e7ef] bg-white p-6 shadow-sm sm:p-8">{children}</div>
  );
}

function SignedInHeaderActions() {
  const { status, user } = useAuth();
  if (status !== 'signedIn' || !user) return null;
  return (
    <div className="flex shrink-0 items-center gap-2 text-sm sm:gap-3">
      <span className="hidden max-w-[12rem] truncate text-[#65758b] md:inline lg:max-w-[14rem]">{user.email}</span>
      <SignOutButton />
    </div>
  );
}
