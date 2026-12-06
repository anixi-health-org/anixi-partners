import { describe, expect, it } from 'vitest';
import { auditActor, auditLabel } from './audit';

describe('audit log', () => {
  it('labels team actions in plain English', () => {
    expect(auditLabel('sponsor.programme.submitted')).toBe('Submitted a programme for activation');
    expect(auditLabel('sponsor.care_management.viewed')).toBe('Opened a member’s care record');
    expect(auditLabel('sponsor.something_new.happened')).toBe('Something new happened');
  });

  it('shows who did team actions', () => {
    expect(auditActor({ action: 'sponsor.team.invited', actorName: 'Thandi', actorEmail: 't@x.test' })).toEqual({
      name: 'Thandi',
      email: 't@x.test',
      hidden: false,
    });
  });

  it('never shows which Patient joined or left', () => {
    const joined = auditActor({ action: 'sponsor.enrolment.joined', actorName: 'Sipho', actorEmail: 'sipho@x.test' });
    expect(joined.hidden).toBe(true);
    expect(joined.name).not.toContain('Sipho');
    expect(joined.email).toBeNull();
    expect(auditLabel('sponsor.enrolment.withdrawn')).toBe('A Patient left a programme');
  });

  it('hides the actor of unknown events by default', () => {
    expect(auditActor({ action: 'sponsor.future.event', actorName: 'X', actorEmail: 'x@x.test' }).hidden).toBe(true);
  });
});
