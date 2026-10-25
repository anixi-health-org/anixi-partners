import type { AuditEntry } from '../services/types';

/** Actions your own team takes in the portal: safe to show who did them. */
const TEAM_ACTIONS: Record<string, string> = {
  'sponsor.organization.updated': 'Updated organisation details',
  'sponsor.team.invited': 'Invited a team member',
  'sponsor.team.updated': 'Changed a team member’s role',
  'sponsor.team.removed': 'Removed a team member',
  'sponsor.team.joined': 'Joined the team',
  'sponsor.programme.created': 'Created a programme',
  'sponsor.programme.updated': 'Edited a programme',
  'sponsor.programme.submitted': 'Submitted a programme for activation',
  'sponsor.eligibility.imported': 'Uploaded an eligibility list',
  'sponsor.eligibility.removed': 'Removed someone from an eligibility list',
  'sponsor.report.exported': 'Exported an outcomes report',
  'sponsor.care_management.listed': 'Opened the care management list',
  'sponsor.care_management.viewed': 'Opened a member’s care record',
  'sponsor.care_management.outreach': 'Logged outreach to a member',
};

/** Actions a Warrior takes in the app. Who did them is never shown: it would reveal who joined. */
const WARRIOR_ACTIONS: Record<string, string> = {
  'sponsor.enrolment.joined': 'A Warrior joined a programme',
  'sponsor.enrolment.withdrawn': 'A Warrior left a programme',
  'sponsor.enrolment.updated': 'A Warrior changed their sharing choice',
};

export function auditLabel(action: string): string {
  const known = TEAM_ACTIONS[action] ?? WARRIOR_ACTIONS[action];
  if (known) return known;
  const tail = action.split('.').slice(1).join(' ').replace(/_/g, ' ').trim();
  return tail ? tail.charAt(0).toUpperCase() + tail.slice(1) : action;
}

export interface AuditActor {
  name: string;
  email: string | null;
  hidden: boolean;
}

/**
 * Shows the actor only for actions your team takes in the portal. Anything else (Warrior
 * enrolments, new event types) hides the person by default, so a name never leaks by accident.
 */
export function auditActor(entry: Pick<AuditEntry, 'action' | 'actorEmail' | 'actorName'>): AuditActor {
  if (entry.action in WARRIOR_ACTIONS || entry.action.startsWith('sponsor.enrolment.')) {
    return { name: 'A Warrior (hidden for privacy)', email: null, hidden: true };
  }
  if (!(entry.action in TEAM_ACTIONS)) {
    return { name: 'Hidden for privacy', email: null, hidden: true };
  }
  if (!entry.actorEmail && !entry.actorName) return { name: 'Anixi', email: null, hidden: false };
  return { name: entry.actorName ?? entry.actorEmail ?? 'Unknown', email: entry.actorName ? entry.actorEmail : null, hidden: false };
}
