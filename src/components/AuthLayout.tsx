import { useEffect, useState, type ReactNode } from 'react';
import { useAuth } from '../auth/useAuth';
import { SignOutButton } from './auth/SignOutButton';
import { AnixiLogo } from './AnixiLogo';
import { PopiaFooter } from './PopiaFooter';

export type AuthHeroSlide = {
  heading: string;
  description: string;
  caption: string;
  image: string;
};

const PARTNER_HERO_SLIDES: AuthHeroSlide[] = [
  {
    heading: 'Sponsor chronic care with confidence',
    description:
      'Medical schemes and employers run programmes on Anixi while Patients keep control of what is shared.',
    caption: 'Insurance & corporate partners',
    image: '/hero-care.png',
  },
  {
    heading: 'Outcomes you can act on',
    description:
      'See de-identified adherence, engagement and programme results. Small groups stay hidden by design.',
    caption: 'De-identified reporting',
    image: '/hero-insight.png',
  },
  {
    heading: 'Built for POPIA in South Africa',
    description:
      'Clinical data stays in-country. Insurer care management only with each Patient’s separate opt-in.',
    caption: 'Secure & compliant',
    image: '/hero-connect.png',
  },
];

const HERO_STATS = [
  { value: 'ZA', label: 'Data hosted in South Africa' },
  { value: 'Opt-in', label: 'Patient consent for sharing' },
  { value: 'POPIA', label: 'Privacy-first by design' },
];

function heroWebp(pngPath: string): string {
  return pngPath.replace(/\.png$/i, '.webp');
}

function AuthHero({ slides = PARTNER_HERO_SLIDES }: { slides?: AuthHeroSlide[] }) {
  const [active, setActive] = useState(0);
  const [warmSlides, setWarmSlides] = useState(() => new Set<number>([0]));

  useEffect(() => {
    setActive(0);
    setWarmSlides(new Set([0]));
  }, [slides]);

  const activeIndex = active < slides.length ? active : 0;

  useEffect(() => {
    const image = slides[0]?.image ?? PARTNER_HERO_SLIDES[0]?.image;
    if (!image) return undefined;
    const href = heroWebp(image);
    const link = document.createElement('link');
    link.rel = 'preload';
    link.as = 'image';
    link.href = href;
    link.type = 'image/webp';
    document.head.appendChild(link);
    return () => link.remove();
  }, [slides]);

  useEffect(() => {
    const warmTimer = window.setTimeout(() => {
      setWarmSlides(new Set(slides.map((_, index) => index)));
    }, 1200);
    return () => window.clearTimeout(warmTimer);
  }, [slides]);

  useEffect(() => {
    setWarmSlides((prev) => {
      const next = new Set(prev);
      next.add(activeIndex);
      next.add((activeIndex + 1) % slides.length);
      return next;
    });
  }, [activeIndex, slides.length]);

  useEffect(() => {
    const id = setInterval(() => {
      setActive((prev) => (prev + 1) % slides.length);
    }, 6000);
    return () => clearInterval(id);
  }, [slides]);

  return (
    <div className="relative hidden h-full min-h-0 overflow-hidden bg-[#0d1310] lg:flex lg:flex-col lg:p-7 xl:p-9">
      {slides.map((slide, index) => {
        if (!warmSlides.has(index)) return null;
        const webp = heroWebp(slide.image);
        return (
          <picture
            key={slide.image}
            className={`absolute inset-0 transition-opacity duration-[1200ms] ease-out ${
              index === activeIndex ? 'scale-100 opacity-100' : 'scale-105 opacity-0'
            }`}
            style={{ transitionProperty: 'opacity, transform' }}
          >
            <source srcSet={webp} type="image/webp" />
            <img
              src={slide.image}
              alt=""
              width={1024}
              height={1536}
              decoding="async"
              loading={index === 0 ? 'eager' : 'lazy'}
              fetchPriority={index === 0 ? 'high' : 'low'}
              className="h-full w-full object-cover object-center"
            />
          </picture>
        );
      })}

      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-t from-[#0a0f0c]/85 via-[#0a0f0c]/15 to-transparent"
      />
      <div
        aria-hidden
        className="absolute inset-0 bg-gradient-to-r from-[#0a0f0c]/90 via-[#0a0f0c]/35 to-transparent"
      />
      <div aria-hidden className="absolute inset-0 bg-[#132018]/15" />

      <div className="relative z-10 flex min-h-0 flex-1 items-center">
        {slides.map((slide, index) => (
          <div
            key={slide.heading}
            className={`absolute inset-x-0 flex flex-col transition-all duration-700 ease-out ${
              index === activeIndex
                ? 'translate-y-0 opacity-100'
                : 'pointer-events-none translate-y-3 opacity-0'
            }`}
          >
            <h2 className="max-w-xl text-3xl font-semibold leading-[1.08] tracking-tight text-white [text-shadow:0_2px_18px_rgba(0,0,0,0.55)] xl:text-[2.35rem]">
              {slide.heading}
            </h2>
          </div>
        ))}
      </div>

      <div className="relative z-10 shrink-0 space-y-3.5">
        <div className="grid grid-cols-3 gap-2.5">
          {HERO_STATS.map(({ value, label }) => (
            <div
              key={label}
              className="rounded-xl border border-white/15 bg-white/10 p-3 shadow-[0_8px_30px_rgba(0,0,0,0.25)] backdrop-blur-md"
            >
              <p className="text-xl font-semibold text-white">{value}</p>
              <p className="mt-0.5 text-[11px] leading-snug text-white/75">{label}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium tracking-wide text-[#e7ce8f] [text-shadow:0_1px_8px_rgba(0,0,0,0.5)]">
            {slides[activeIndex]?.caption}
          </span>
          <div className="flex items-center gap-2">
            {slides.map((slide, index) => (
              <button
                key={slide.heading}
                type="button"
                onClick={() => setActive(index)}
                aria-label={`Show slide ${index + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${
                  index === activeIndex ? 'w-7 bg-[#e7ce8f]' : 'w-2.5 bg-white/35 hover:bg-white/60'
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function SignedInActions() {
  const { status, user } = useAuth();
  if (status !== 'signedIn' || !user) return null;
  return (
    <div className="absolute right-0 top-0 flex items-center gap-3 text-sm">
      <span className="hidden max-w-[14rem] truncate text-gray-500 sm:inline">{user.email}</span>
      <SignOutButton />
    </div>
  );
}

type MaxWidth = 'md' | 'lg' | 'xl' | '2xl';

export function AuthLayout({
  title,
  children,
  wide = false,
  maxWidth,
  compact = false,
  heroSlides,
}: {
  title: string;
  subtitle?: ReactNode;
  children: ReactNode;
  /** @deprecated use maxWidth="2xl" */
  wide?: boolean;
  maxWidth?: MaxWidth;
  compact?: boolean;
  heroSlides?: AuthHeroSlide[];
}) {
  const widthClass = {
    md: 'max-w-md',
    lg: 'max-w-lg',
    xl: 'max-w-2xl',
    '2xl': 'max-w-3xl',
  }[maxWidth ?? (wide ? '2xl' : 'md')];

  return (
    <div className="h-dvh max-h-dvh w-full overflow-hidden bg-anixi-beige lg:grid lg:grid-cols-2">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <div
        className={`relative flex h-full min-h-0 flex-col items-center overflow-x-hidden px-4 sm:px-6 lg:px-8 ${
          compact
            ? 'justify-center overflow-hidden py-4 sm:py-5'
            : 'overflow-y-auto overscroll-y-contain py-6 sm:py-8'
        }`}
      >
        <div aria-hidden className="pointer-events-none absolute inset-0">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_28%_18%,rgba(66,89,80,0.07),transparent_55%),radial-gradient(circle_at_82%_88%,rgba(231,206,143,0.16),transparent_52%)]" />
          <div className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-anixi-green/15 blur-[70px]" />
          <div className="absolute -bottom-28 -right-16 h-80 w-80 rounded-full bg-[#e7ce8f]/25 blur-[70px]" />
          <div className="absolute inset-0 opacity-50 [background-image:radial-gradient(rgba(66,89,80,0.12)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)] [-webkit-mask-image:radial-gradient(ellipse_at_center,black,transparent_72%)]" />
        </div>

        <div
          id="main"
          className={`relative ${widthClass} w-full ${compact ? 'space-y-3' : 'my-auto space-y-5'}`}
        >
          <SignedInActions />
          <div className="flex flex-col items-center text-center">
            <AnixiLogo variant="auth" linkTo="/" showWordmark={false} />
            <h1
              className={`font-semibold text-anixi-green ${compact ? 'text-2xl sm:text-[1.75rem]' : 'text-3xl'}`}
            >
              {title}
            </h1>
          </div>
          {children}
          <PopiaFooter />
        </div>
      </div>

      <AuthHero slides={heroSlides} />
    </div>
  );
}
