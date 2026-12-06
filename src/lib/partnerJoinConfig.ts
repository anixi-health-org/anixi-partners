import type { AuthHeroSlide } from '../components/AuthLayout';
import type { OrgKind } from '../services/types';

const BASE_HERO: AuthHeroSlide[] = [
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

export type PartnerJoinConfig = {
  layoutTitle: string;
  layoutSubtitle: string;
  cardTitle: string;
  cardDescription: string;
  nameLabel: string;
  namePlaceholder: string;
  emailPlaceholder: string;
  joinPageHint: { title: string; steps: string[]; detail: string };
  nextSteps: string[];
  heroSlides: AuthHeroSlide[];
};

const CONFIG: Record<OrgKind, PartnerJoinConfig> = {
  insurer: {
    layoutTitle: 'Create your partner account',
    layoutSubtitle: 'For medical schemes, administrators and health insurers.',
    cardTitle: 'Insurance partner signup',
    cardDescription: 'You will apply on behalf of your scheme or insurer after this step.',
    nameLabel: 'Your name',
    namePlaceholder: 'Full name',
    emailPlaceholder: 'you@scheme.co.za',
    joinPageHint: {
      title: 'Insurance partner path',
      steps: [
        'Create your work account',
        'Submit your organisation application',
        'Anixi reviews and records your DPA before go-live',
      ],
      detail: 'You will see de-identified outcomes only unless Patients opt in to insurer care management.',
    },
    nextSteps: [
      'Create your account with a work email',
      'Tell us about your scheme or administrator',
      'Our partnerships team reviews and activates your portal',
    ],
    heroSlides: BASE_HERO,
  },
  employer: {
    layoutTitle: 'Create your partner account',
    layoutSubtitle: 'For employers, unions and wellness programmes.',
    cardTitle: 'Corporate partner signup',
    cardDescription: 'You will apply on behalf of your organisation after this step.',
    nameLabel: 'Your name',
    namePlaceholder: 'Full name',
    emailPlaceholder: 'you@company.co.za',
    joinPageHint: {
      title: 'Corporate partner path',
      steps: [
        'Create your work account',
        'Submit your employer application',
        'Anixi reviews and records your DPA before go-live',
      ],
      detail: 'Corporate partners never see individual Patient health information.',
    },
    nextSteps: [
      'Create your account with a work email',
      'Tell us about your organisation and covered lives',
      'Our partnerships team reviews and activates your portal',
    ],
    heroSlides: BASE_HERO,
  },
};

export function getPartnerJoinConfig(kind: OrgKind): PartnerJoinConfig {
  return CONFIG[kind];
}

export function parseOrgKind(raw: string | null): OrgKind | null {
  return raw === 'insurer' || raw === 'employer' ? raw : null;
}
