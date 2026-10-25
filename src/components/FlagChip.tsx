import { Chip } from './Chip';
import { flagDescription, flagLabel, flagTone } from '../lib/flags';

const TONE_TO_CHIP = { danger: 'red', warning: 'amber', neutral: 'grey' } as const;

export function FlagChip({ flag }: { flag: string }) {
  return (
    <Chip tone={TONE_TO_CHIP[flagTone(flag)]} title={flagDescription(flag) ?? undefined}>
      {flagLabel(flag)}
    </Chip>
  );
}
