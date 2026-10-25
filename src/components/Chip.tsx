import type { ReactNode } from 'react';
import type { ProgrammeStatus } from '../services/types';
import { PROGRAMME_STATUS_LABELS } from '../lib/labels';

export type ChipTone = 'neutral' | 'teal' | 'amber' | 'red' | 'grey' | 'blue';

const TONES: Record<ChipTone, string> = {
  neutral: 'bg-anixi-slate text-anixi-ink border-anixi-line',
  teal: 'bg-anixi-mint text-anixi-teal border-anixi-teal/20',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  red: 'bg-red-50 text-red-700 border-red-200',
  grey: 'bg-gray-100 text-gray-600 border-gray-200',
  blue: 'bg-sky-50 text-sky-800 border-sky-200',
};

export function Chip({ tone = 'neutral', children, title }: { tone?: ChipTone; children: ReactNode; title?: string }) {
  return (
    <span
      title={title}
      className={`inline-flex items-center whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}

const STATUS_TONE: Record<ProgrammeStatus, ChipTone> = {
  draft: 'neutral',
  pending_activation: 'amber',
  active: 'teal',
  closed: 'grey',
};

export function ProgrammeStatusChip({ status }: { status: ProgrammeStatus }) {
  return <Chip tone={STATUS_TONE[status] ?? 'neutral'}>{PROGRAMME_STATUS_LABELS[status] ?? status}</Chip>;
}
