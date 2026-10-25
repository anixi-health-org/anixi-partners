import { Link } from 'react-router';
import { AuthLayout } from '../components/AuthLayout';
import { EmptyState } from '../components/Feedback';

export function NotFoundPage() {
  return (
    <AuthLayout title="Page not found" subtitle="The link may be old or mistyped.">
      <Link to="/" className="btn-primary">
        Go to Anixi for Partners
      </Link>
    </AuthLayout>
  );
}

/** Inside the organisation shell, so the sidebar stays. */
export function OrgNotFoundPage() {
  return (
    <EmptyState title="Page not found" action={<Link to=".." relative="path" className="btn-secondary">Back</Link>}>
      The link may be old or mistyped. Use the menu to find what you need.
    </EmptyState>
  );
}
