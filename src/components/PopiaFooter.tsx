import { privacyNoticeUrl } from '../lib/privacy';

type PopiaFooterProps = {
  className?: string;
  /** Auth pages use gray-500; onboarding shell uses muted slate. */
  variant?: 'auth' | 'app';
};

/** Matches doctor portal auth footer: link to POPIA notice + short compliance line. */
export function PopiaFooter({ className = '', variant = 'auth' }: PopiaFooterProps) {
  const url = privacyNoticeUrl();
  const textClass = variant === 'auth' ? 'text-gray-500' : 'text-[#65758b]';

  return (
    <p className={`text-center text-sm leading-relaxed ${textClass} ${className}`.trim()}>
      <a
        href={url}
        target="_blank"
        rel="noopener noreferrer"
        className="font-medium text-anixi-green hover:underline"
      >
        Privacy notice (POPIA)
      </a>
      <span className="mx-1.5 hidden sm:inline" aria-hidden>
        ·
      </span>
      <span className="mt-1 block sm:mt-0 sm:inline">
        Clinical data stays in South Africa (POPIA section 72). 
      </span>
    </p>
  );
}
