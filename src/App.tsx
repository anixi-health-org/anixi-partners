import { createBrowserRouter, Outlet, RouterProvider } from 'react-router';
import { QueryClientProvider } from '@tanstack/react-query';
import { makeQueryClient } from './lib/queryClient';
import { AuthProvider } from './auth/AuthContext';
import { RequireAuth } from './auth/RequireAuth';
import { OrgShell } from './components/OrgShell';
import { RequirePermission } from './components/RequirePermission';
import { LoginPage } from './pages/auth/LoginPage';
import { SignupKindPage } from './pages/auth/SignupKindPage';
import { SignupCreatePage } from './pages/auth/SignupCreatePage';
import { InvitePage } from './pages/auth/InvitePage';
import { LandingPage } from './pages/onboarding/LandingPage';
import { ApplyPage } from './pages/onboarding/ApplyPage';
import { ApplicationStatusPage } from './pages/onboarding/ApplicationStatusPage';
import { OrgPickerPage } from './pages/onboarding/OrgPickerPage';
import { OverviewPage } from './pages/overview/OverviewPage';
import { ProgrammesPage } from './pages/programmes/ProgrammesPage';
import { ProgrammeDetailPage } from './pages/programmes/ProgrammeDetailPage';
import { ProgrammeEditorPage } from './pages/programmes/ProgrammeEditorPage';
import { ScreeningsPage } from './pages/screenings/ScreeningsPage';
import { EligibilityPage } from './pages/eligibility/EligibilityPage';
import { OutcomesPage } from './pages/outcomes/OutcomesPage';
import { CareListPage } from './pages/care/CareListPage';
import { CareMemberPage } from './pages/care/CareMemberPage';
import { TeamPage } from './pages/team/TeamPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { AuditPage } from './pages/audit/AuditPage';
import { SettingsPage } from './pages/settings/SettingsPage';
import { NotFoundPage, OrgNotFoundPage } from './pages/NotFoundPage';
import { OccupationalPage } from './pages/occupational/OccupationalPage';

const queryClient = makeQueryClient();

function Root() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

const guarded = (element: React.ReactNode) => <RequireAuth>{element}</RequireAuth>;

const router = createBrowserRouter([
  {
    element: <Root />,
    children: [
      { path: '/login', element: <LoginPage /> },
      { path: '/signup', element: <SignupKindPage /> },
      { path: '/signup/create', element: <SignupCreatePage /> },
      { path: '/invite/:token', element: <InvitePage /> },
      { path: '/', element: guarded(<LandingPage />) },
      { path: '/apply', element: guarded(<ApplyPage />) },
      { path: '/application', element: guarded(<ApplicationStatusPage />) },
      { path: '/orgs', element: guarded(<OrgPickerPage />) },
      {
        path: '/o/:orgId',
        element: guarded(<OrgShell />),
        children: [
          { index: true, element: <RequirePermission page="overview"><OverviewPage /></RequirePermission> },
          { path: 'programmes', element: <ProgrammesPage /> },
          { path: 'programmes/new', element: <ProgrammeEditorPage /> },
          { path: 'programmes/:programmeId', element: <ProgrammeDetailPage /> },
          { path: 'programmes/:programmeId/edit', element: <ProgrammeEditorPage /> },
          { path: 'screenings', element: <RequirePermission page="screenings"><ScreeningsPage /></RequirePermission> },
          { path: 'eligibility', element: <RequirePermission page="eligibility"><EligibilityPage /></RequirePermission> },
          { path: 'outcomes', element: <RequirePermission page="outcomes"><OutcomesPage /></RequirePermission> },
          { path: 'occupational', element: <RequirePermission page="occupational"><OccupationalPage /></RequirePermission> },
          { path: 'care', element: <RequirePermission page="care"><CareListPage /></RequirePermission> },
          { path: 'care/:enrolmentId', element: <RequirePermission page="care"><CareMemberPage /></RequirePermission> },
          { path: 'team', element: <TeamPage /> },
          { path: 'reports', element: <RequirePermission page="reports"><ReportsPage /></RequirePermission> },
          { path: 'audit', element: <RequirePermission page="audit"><AuditPage /></RequirePermission> },
          { path: 'settings', element: <SettingsPage /> },
          { path: '*', element: <OrgNotFoundPage /> },
        ],
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]);

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
