import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { canOpen, navItem, type NavKey } from '../lib/permissions';
import { useOrg } from './OrgContext';
import { EmptyState } from './Feedback';

/** Mirrors the sidebar: a page the role cannot use explains why instead of failing with a 403. */
export function RequirePermission({ page, children }: { page: NavKey; children: ReactNode }) {
  const org = useOrg();
  const item = navItem(page);
  if (canOpen(org, item)) return <>{children}</>;
  const suspended = org.status !== 'active';
  return (
    <EmptyState
      title={suspended ? 'This organisation is not active right now' : 'Your role cannot open this page'}
      action={
        <Link to={`/o/${org.id}/settings`} className="btn-secondary">
          Go to settings
        </Link>
      }
    >
      {suspended
        ? 'Anixi has paused this organisation. Contact partners@anixihealth.com to find out more.'
        : 'Ask an owner or admin of your organisation if you need access.'}
    </EmptyState>
  );
}
