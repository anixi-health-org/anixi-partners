import { Link, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { Banner, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { acceptInvite, previewInvite } from '../../services/team';
import { KIND_LABELS, ROLE_DESCRIPTIONS, ROLE_LABELS } from '../../lib/labels';
import { formatDate } from '../../lib/format';
import { rememberOrg } from '../../lib/routing';

export function InvitePage() {
  const { token = '' } = useParams();
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const preview = useQuery({ queryKey: ['invite', token], queryFn: () => previewInvite(token), retry: false });
  const accept = useMutation({
    mutationFn: () => acceptInvite(token),
    onSuccess: async (org) => {
      rememberOrg(org.id);
      await queryClient.invalidateQueries({ queryKey: ['mine'] });
      navigate(`/o/${org.id}`, { replace: true });
    },
  });

  if (preview.isPending || status === 'loading') {
    return (
      <AuthLayout title="Team invitation">
        <LoadingBlock />
      </AuthLayout>
    );
  }
  if (preview.isError) {
    return (
      <AuthLayout title="Team invitation">
        <ErrorState error={preview.error} />
        <p className="mt-4 text-sm text-anixi-muted">Ask the person who invited you to send a new invitation.</p>
        <Link to="/login" className="btn-secondary mt-4">
          Go to sign in
        </Link>
      </AuthLayout>
    );
  }

  const invite = preview.data;
  const here = `/invite/${encodeURIComponent(token)}`;
  const query = new URLSearchParams({ next: here, email: invite.email, kind: invite.kind }).toString();
  const sameEmail = user && user.email.toLowerCase() === invite.email.toLowerCase();

  return (
    <AuthLayout title={`Join ${invite.organizationName}`} subtitle={`${KIND_LABELS[invite.kind]} on Anixi for Partners`}>
      <dl className="grid gap-3 rounded-xl bg-anixi-beige p-4 text-sm">
        <div>
          <dt className="text-anixi-muted">Invitation for</dt>
          <dd className="font-medium">{invite.email}</dd>
        </div>
        <div>
          <dt className="text-anixi-muted">Your role</dt>
          <dd className="font-medium">{ROLE_LABELS[invite.role] ?? invite.role}</dd>
          <dd className="text-xs text-anixi-muted">{ROLE_DESCRIPTIONS[invite.role]}</dd>
        </div>
        <div>
          <dt className="text-anixi-muted">Expires</dt>
          <dd className="font-medium">{formatDate(invite.expiresAt)}</dd>
        </div>
      </dl>

      <div className="mt-6 space-y-3">
        {status === 'signedIn' && user ? (
          sameEmail ? (
            <>
              <FormError error={accept.error} />
              <button type="button" className="btn-primary w-full" disabled={accept.isPending} onClick={() => accept.mutate()}>
                {accept.isPending ? 'Joining' : `Join ${invite.organizationName}`}
              </button>
            </>
          ) : (
            <>
              <Banner tone="warning" title="Different account">
                You are signed in as {user.email}, but this invitation is for {invite.email}. Sign out and sign in with
                that email to accept.
              </Banner>
              <button
                type="button"
                className="btn-secondary w-full"
                onClick={async () => {
                  await signOut();
                  navigate(`/login?${query}`);
                }}
              >
                Sign out and switch account
              </button>
            </>
          )
        ) : (
          <>
            <Link to={`/login?${query}`} className="btn-primary w-full">
              I already have an account
            </Link>
            <Link to={`/signup?${query}`} className="btn-secondary w-full">
              Create an account with {invite.email}
            </Link>
          </>
        )}
      </div>
    </AuthLayout>
  );
}
