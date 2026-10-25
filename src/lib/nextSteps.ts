import type { Organization, Overview, Programme, TeamMember } from '../services/types';
import { can } from './permissions';

export interface NextStep {
  key: 'team' | 'programme' | 'eligibility' | 'joinCode';
  label: string;
  detail: string;
  done: boolean;
  path: string;
}

/** Built only from real data: team size, programmes, list size and whether anyone joined. */
export function nextSteps(input: {
  org: Pick<Organization, 'kind' | 'myPermissions'>;
  team: Pick<TeamMember, 'status'>[] | undefined;
  programmes: Pick<Programme, 'status' | 'joinCode'>[] | undefined;
  overview: Pick<Overview, 'eligibleOnLists' | 'outcomes'> | undefined;
}): NextStep[] {
  const { org, team, programmes, overview } = input;
  const steps: NextStep[] = [];
  const isInsurer = org.kind === 'insurer';
  if (can(org, 'manageTeam')) {
    const others = (team ?? []).filter((m) => m.status === 'active' || m.status === 'invited').length;
    steps.push({
      key: 'team',
      label: 'Invite your team',
      detail: isInsurer ? 'Add analysts, admins and care managers.' : 'Add the colleagues who run your wellness benefits.',
      done: others > 1,
      path: 'team',
    });
  }
  if (can(org, 'manageProgrammes')) {
    steps.push({
      key: 'programme',
      label: 'Create a programme',
      detail: 'Say what you cover, then submit it so Anixi can switch it on.',
      done: (programmes ?? []).length > 0,
      path: 'programmes',
    });
  }
  if (can(org, 'manageEligibility')) {
    steps.push({
      key: 'eligibility',
      label: isInsurer ? 'Upload your member list' : 'Upload your employee list',
      detail: 'Warriors on the list see your programme in the Anixi app.',
      done: (overview?.eligibleOnLists ?? 0) > 0,
      path: 'eligibility',
    });
  }
  const live = (programmes ?? []).filter((p) => p.status === 'active' && p.joinCode);
  if (live.length || can(org, 'manageProgrammes')) {
    const active = overview?.outcomes.enrolment.active;
    // Anyone joined (a hidden count still means at least one person).
    const joined = Boolean(active && (active.suppressed || (active.value ?? 0) > 0));
    steps.push({
      key: 'joinCode',
      label: 'Share your join code',
      detail: live.length
        ? 'Send the code or the "How to join" card to the people you cover.'
        : 'You get a join code once Anixi activates a programme.',
      done: joined,
      path: 'programmes',
    });
  }
  return steps;
}
