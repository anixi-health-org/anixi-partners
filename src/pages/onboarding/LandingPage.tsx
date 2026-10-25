import { Navigate } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { fetchMyOrganizations } from '../../services/organizations';
import { fetchMyApplication } from '../../services/applications';
import { landingPath, lastOrg } from '../../lib/routing';
import { ErrorState, FullPageSpinner } from '../../components/Feedback';

/** "/": decides where a signed-in partner belongs. */
export function LandingPage() {
  const mine = useQuery({ queryKey: ['mine'], queryFn: fetchMyOrganizations });
  const application = useQuery({ queryKey: ['application'], queryFn: fetchMyApplication });
  if (mine.isPending || application.isPending) return <FullPageSpinner />;
  if (mine.isError || application.isError) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <ErrorState
          error={mine.error ?? application.error}
          onRetry={() => {
            void mine.refetch();
            void application.refetch();
          }}
        />
      </div>
    );
  }
  return <Navigate to={landingPath({ orgs: mine.data, application: application.data, lastOrgId: lastOrg() })} replace />;
}
