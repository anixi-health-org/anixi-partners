import { useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { useAuth } from '../../auth/useAuth';
import { PageHeader } from '../../components/PageHeader';
import { Banner, EmptyState, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { ConfirmButton } from '../../components/ConfirmButton';
import { Chip } from '../../components/Chip';
import { changeRole, fetchTeam, inviteMember, removeMember } from '../../services/team';
import { assignableRoles, can } from '../../lib/permissions';
import { ROLE_DESCRIPTIONS, ROLE_LABELS } from '../../lib/labels';
import { formatDate } from '../../lib/format';
import type { MemberRole, TeamMember } from '../../services/types';

export function TeamPage() {
  const org = useOrg();
  const team = useQuery({ queryKey: ['team', org.id], queryFn: () => fetchTeam(org.id) });
  const canManage = can(org, 'manageTeam');
  const active = (team.data ?? []).filter((m) => m.status === 'active');
  const invited = (team.data ?? []).filter((m) => m.status === 'invited');

  return (
    <div>
      <PageHeader title="Team" description="Who can use Anixi for Partners for your organisation, and what each person can do." />
      <div className="space-y-6">
        {canManage ? <InviteForm /> : null}
        {team.isPending ? <LoadingBlock /> : null}
        {team.isError ? <ErrorState error={team.error} onRetry={() => team.refetch()} /> : null}
        {team.data ? (
          <>
            <MemberTable title="Members" members={active} canManage={canManage} />
            {invited.length ? (
              <MemberTable title="Pending invitations" members={invited} canManage={canManage} />
            ) : canManage ? (
              <EmptyState title="No pending invitations">Invitations you send appear here until they are accepted.</EmptyState>
            ) : null}
          </>
        ) : null}
        <section className="card" aria-labelledby="roles-heading">
          <h2 id="roles-heading" className="text-base font-semibold text-anixi-green">
            Roles
          </h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {org.roles.map((role) => (
              <div key={role}>
                <dt className="font-medium">{ROLE_LABELS[role]}</dt>
                <dd className="text-anixi-muted">{ROLE_DESCRIPTIONS[role]}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
}

function InviteForm() {
  const org = useOrg();
  const queryClient = useQueryClient();
  const roles = assignableRoles(org);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<MemberRole>(roles.includes('analyst') ? 'analyst' : roles[0] ?? 'analyst');
  const invite = useMutation({
    mutationFn: () => inviteMember(org.id, email, role),
    onSuccess: async () => {
      setEmail('');
      await queryClient.invalidateQueries({ queryKey: ['team', org.id] });
    },
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (email.trim()) invite.mutate();
  }

  return (
    <section className="card" aria-labelledby="invite-heading">
      <h2 id="invite-heading" className="text-base font-semibold text-anixi-green">
        Invite someone
      </h2>
      <form onSubmit={onSubmit} className="mt-3 grid gap-3 sm:grid-cols-[1fr_12rem_auto] sm:items-end">
        <div>
          <label htmlFor="invite-email" className="label">
            Work email
          </label>
          <input id="invite-email" type="email" className="input" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </div>
        <div>
          <label htmlFor="invite-role" className="label">
            Role
          </label>
          <select id="invite-role" className="input" value={role} onChange={(e) => setRole(e.target.value as MemberRole)}>
            {roles.map((item) => (
              <option key={item} value={item}>
                {ROLE_LABELS[item]}
              </option>
            ))}
          </select>
        </div>
        <button type="submit" className="btn-primary" disabled={invite.isPending || !email.trim()}>
          {invite.isPending ? 'Sending' : 'Send invitation'}
        </button>
      </form>
      <div className="mt-3 space-y-2">
        <FormError error={invite.error} />
        {invite.isSuccess ? (
          <Banner tone="success" role="status">
            Invitation sent to {invite.data.email}. It is valid for 14 days.
          </Banner>
        ) : null}
      </div>
    </section>
  );
}

function MemberTable({ title, members, canManage }: { title: string; members: TeamMember[]; canManage: boolean }) {
  const org = useOrg();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const roles = assignableRoles(org);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ['team', org.id] });
  const update = useMutation({
    mutationFn: ({ id, role }: { id: string; role: MemberRole }) => changeRole(org.id, id, role),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: (id: string) => removeMember(org.id, id), onSuccess: refresh });
  const headingId = `team-${title.replace(/\s+/g, '-').toLowerCase()}`;

  return (
    <section className="card" aria-labelledby={headingId}>
      <h2 id={headingId} className="text-base font-semibold text-anixi-green">
        {title} ({members.length})
      </h2>
      <div className="mt-2 space-y-2">
        <FormError error={update.error ?? remove.error} />
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="min-w-full divide-y divide-anixi-line">
          <thead>
            <tr>
              <th scope="col" className="table-head">Person</th>
              <th scope="col" className="table-head">Role</th>
              <th scope="col" className="table-head">{members[0]?.status === 'invited' ? 'Expires' : 'Added'}</th>
              {canManage ? <th scope="col" className="table-head"><span className="sr-only">Actions</span></th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-anixi-line">
            {members.map((member) => {
              const isMe = Boolean(user && member.userId === user.id);
              // Only owners may change or remove owners; the API enforces this too.
              const locked = isMe || (member.role === 'owner' && org.myRole !== 'owner');
              return (
                <tr key={member.id}>
                  <td className="table-cell">
                    <div className="font-medium">{member.displayName ?? member.email}</div>
                    {member.displayName ? <div className="text-xs text-anixi-muted">{member.email}</div> : null}
                    {isMe ? <Chip tone="teal">You</Chip> : null}
                  </td>
                  <td className="table-cell">
                    {canManage && !locked ? (
                      <>
                        <label htmlFor={`role-${member.id}`} className="sr-only">
                          Role for {member.email}
                        </label>
                        <select
                          id={`role-${member.id}`}
                          className="input py-1.5"
                          value={member.role}
                          disabled={update.isPending}
                          onChange={(e) => update.mutate({ id: member.id, role: e.target.value as MemberRole })}
                        >
                          {(roles.includes(member.role) ? roles : [member.role, ...roles]).map((role) => (
                            <option key={role} value={role}>
                              {ROLE_LABELS[role]}
                            </option>
                          ))}
                        </select>
                      </>
                    ) : (
                      ROLE_LABELS[member.role] ?? member.role
                    )}
                  </td>
                  <td className="table-cell text-xs text-anixi-muted">
                    {member.status === 'invited' ? formatDate(member.inviteExpiresAt) : formatDate(member.createdAt)}
                  </td>
                  {canManage ? (
                    <td className="table-cell text-right">
                      {!locked ? (
                        <ConfirmButton
                          ariaLabel={`${member.status === 'invited' ? 'Cancel invitation for' : 'Remove'} ${member.email}`}
                          confirmLabel={member.status === 'invited' ? 'Yes, cancel it' : 'Yes, remove'}
                          disabled={remove.isPending}
                          onConfirm={() => remove.mutate(member.id)}
                        >
                          {member.status === 'invited' ? 'Cancel invitation' : 'Remove'}
                        </ConfirmButton>
                      ) : null}
                    </td>
                  ) : null}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
