import { Link } from 'react-router';

type AnixiLogoProps = {
  variant?: 'sidebar' | 'header' | 'auth';
  showTagline?: boolean;
  showWordmark?: boolean;
  subtitle?: string;
  className?: string;
  linkTo?: string | null;
  onClick?: () => void;
};

export function AnixiLogo({
  variant = 'sidebar',
  showTagline = true,
  showWordmark = true,
  subtitle = 'Partners',
  className = '',
  linkTo = '/',
  onClick,
}: AnixiLogoProps) {
  const isSidebar = variant === 'sidebar';
  const isAuth = variant === 'auth';

  if (isAuth && !showWordmark) {
    const img = (
      <picture className="mx-auto mb-1.5 block h-14 w-14 sm:h-16 sm:w-16">
        <source srcSet="/anixi-auth-mark.webp" type="image/webp" />
        <img
          src="/anixi-email-logo.png"
          alt="Anixi Health"
          width={144}
          height={144}
          decoding="async"
          fetchPriority="high"
          className="h-full w-full object-contain"
        />
      </picture>
    );
    return linkTo ? (
      <Link to={linkTo} onClick={onClick}>
        {img}
      </Link>
    ) : (
      img
    );
  }

  const content = (
    <div className={`flex items-center gap-3.5 ${className}`}>
      <img
        src={isSidebar ? '/anixi-logo-white.png' : '/anixi.png'}
        alt=""
        className={[
          'shrink-0 object-contain',
          isSidebar && 'h-14 w-14 mix-blend-screen',
          isAuth && 'h-16 w-16',
          variant === 'header' && 'h-8 w-8',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-hidden
      />
      {showWordmark ? (
        <div className="min-w-0">
          <p
            className={[
              'font-sans font-semibold leading-tight tracking-tight',
              isSidebar && 'text-[1.15rem] text-white',
              isAuth && 'text-2xl text-anixi-green',
              variant === 'header' && 'text-sm text-anixi-green',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            Anixi Health
          </p>
          {showTagline ? (
            <p
              className={[
                'font-sans font-medium tracking-[0.04em]',
                isSidebar && 'mt-0.5 text-xs text-white/90',
                (isAuth || variant === 'header') && 'text-[11px] text-gray-500',
              ]
                .filter(Boolean)
                .join(' ')}
            >
              {subtitle}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );

  if (linkTo) {
    return (
      <Link
        to={linkTo}
        onClick={onClick}
        className="block rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-white/40"
      >
        {content}
      </Link>
    );
  }

  return content;
}
