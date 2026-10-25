import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { fetchMyOrganizations } from '../services/organizations';
import { navFor } from '../lib/permissions';
import { KIND_SHORT, ROLE_LABELS } from '../lib/labels';
import { rememberOrg } from '../lib/routing';
import { useAuth } from '../auth/useAuth';
import { Brand } from './Brand';
import { EmptyState, ErrorState, FullPageSpinner } from './Feedback';
import { OrgContext } from './OrgContext';
import type { Organization } from '../services/types';

export function OrgShell() {
  const { orgId = '' } = useParams();
  const mine = useQuery({ queryKey: ['mine'], queryFn: fetchMyOrganizations });
  const org = mine.data?.find((item) => item.id === orgId) ?? null;

  useEffect(() => {
    if (org) rememberOrg(org.id);
  }, [org]);

  if (mine.isPending) return <FullPageSpinner />;
  if (mine.isError) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <ErrorState error={mine.error} onRetry={() => mine.refetch()} />
      </div>
    );
  }
  if (!org) {
    return (
      <div className="mx-auto max-w-lg p-6">
        <EmptyState
          title="Organisation not found"
          action={
            <Link to="/" className="btn-primary">
              Go to my organisations
            </Link>
          }
        >
          You are not a member of this organisation, or it is no longer active on Anixi.
        </EmptyState>
      </div>
    );
  }
  return <Shell org={org} orgs={mine.data ?? []} />;
}

function Shell({ org, orgs }: { org: Organization; orgs: Organization[] }) {
  const [menuOpen, setMenuOpen] = useState(false);
  const close = () => setMenuOpen(false);
  return (
    <OrgContext.Provider value={org}>
      <div className="min-h-full lg:flex">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-anixi-line bg-white px-4 py-3 lg:hidden">
          <Brand compact />
          <button
            type="button"
            className="btn-secondary px-3"
            aria-expanded={menuOpen}
            aria-controls="org-sidebar"
            onClick={() => setMenuOpen((open) => !open)}
          >
            {menuOpen ? 'Close menu' : 'Menu'}
          </button>
        </div>
        {menuOpen ? (
          <div className="fixed inset-0 z-30 bg-black/20 lg:hidden" aria-hidden="true" onClick={close} />
        ) : null}
        <aside
          id="org-sidebar"
          className={`no-print fixed inset-y-0 left-0 z-40 w-72 max-w-[85vw] transform overflow-y-auto border-r border-anixi-line bg-white transition-transform lg:static lg:z-auto lg:w-64 lg:max-w-none lg:translate-x-0 ${
            menuOpen ? 'translate-x-0' : '-translate-x-full'
          }`}
          onKeyDown={(event) => {
            if (event.key === 'Escape') close();
          }}
        >
          <div className="flex justify-end px-4 pt-3 lg:hidden">
            <button type="button" className="btn-ghost" onClick={close}>
              Close menu
            </button>
          </div>
          <Sidebar org={org} orgs={orgs} onNavigate={close} />
        </aside>
        <div className="min-w-0 flex-1">
          {org.status === 'suspended' ? (
            <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:px-8" role="status">
              <strong>This organisation is suspended.</strong> Programmes, reports and member lists are paused.
              Contact partners@anixihealth.com to restore access.
            </div>
          ) : null}
          <main id="main" className="mx-auto max-w-6xl px-4 py-6 sm:px-8 sm:py-8">
            <Outlet />
          </main>
        </div>
      </div>
    </OrgContext.Provider>
  );
}

function Sidebar({ org, orgs, onNavigate }: { org: Organization; orgs: Organization[]; onNavigate: () => void }) {
  const navigate = useNavigate();
  const { user, signOut } = useAuth();
  const items = navFor(org);
  return (
    <div className="flex min-h-full flex-col p-4">
      <Link to={`/o/${org.id}`} onClick={onNavigate} className="mb-5 hidden lg:block" aria-label="Overview">
        <Brand />
      </Link>
      <div className="rounded-xl bg-anixi-beige p-3">
        <p className="truncate text-sm font-semibold text-anixi-green" title={org.name}>
          {org.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-white px-2 py-0.5 font-medium text-anixi-teal">{KIND_SHORT[org.kind]}</span>
          <span className="text-anixi-muted">{ROLE_LABELS[org.myRole] ?? org.myRole}</span>
        </div>
        {orgs.length > 1 ? (
          <div className="mt-3">
            <label htmlFor="org-switcher" className="sr-only">
              Switch organisation
            </label>
            <select
              id="org-switcher"
              className="input py-1.5 text-xs"
              value={org.id}
              onChange={(event) => {
                onNavigate();
                navigate(`/o/${event.target.value}`);
              }}
            >
              {orgs.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
      </div>
      <nav aria-label="Organisation" className="mt-5 flex-1">
        <ul className="space-y-1">
          {items.map((item) => (
            <li key={item.key}>
              <NavLink
                to={item.path ? `/o/${org.id}/${item.path}` : `/o/${org.id}`}
                end={item.path === ''}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `block rounded-lg px-3 py-2 text-sm font-medium transition ${
                    isActive ? 'bg-anixi-mint text-anixi-teal' : 'text-anixi-ink hover:bg-anixi-slate hover:text-anixi-teal'
                  }`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-6 border-t border-anixi-line pt-4">
        <p className="truncate text-sm font-medium text-anixi-ink">{user?.display_name || user?.email}</p>
        {user?.display_name ? <p className="truncate text-xs text-anixi-muted">{user.email}</p> : null}
        <button
          type="button"
          className="btn-ghost mt-2 w-full justify-start px-0"
          onClick={async () => {
            await signOut();
            navigate('/login', { replace: true });
          }}
        >
          Sign out
        </button>
      </div>
    </div>
  );
}
