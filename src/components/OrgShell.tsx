import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { fetchMyOrganizations } from '../services/organizations';
import { navFor } from '../lib/permissions';
import { KIND_SHORT, ROLE_LABELS } from '../lib/labels';
import { rememberOrg } from '../lib/routing';
import { useAuth } from '../auth/useAuth';
import { AnixiLogo } from './AnixiLogo';
import { SignOutButton } from './auth/SignOutButton';
import { EmptyState, ErrorState, FullPageSpinner } from './Feedback';
import { OrgContext } from './OrgContext';
import type { Organization } from '../services/types';
import { planNotices } from '../lib/plan';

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
      <div className="flex min-h-full lg:min-h-dvh">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2"
        >
          Skip to content
        </a>
        <div className="no-print sticky top-0 z-30 flex items-center justify-between border-b border-anixi-line bg-white px-4 py-3 lg:hidden">
          <AnixiLogo variant="header" subtitle="Partners" linkTo="/" showTagline />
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
          className={`no-print fixed inset-y-0 left-0 z-40 flex h-dvh max-h-dvh w-72 max-w-[85vw] transform flex-col overflow-hidden bg-anixi-green transition-transform lg:sticky lg:top-0 lg:z-auto lg:h-dvh lg:w-64 lg:max-w-none lg:translate-x-0 ${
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
        <div className="min-w-0 flex-1 bg-[#f8fafc]">
          {org.status === 'suspended' ? (
            <div className="no-print border-b border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:px-8" role="status">
              <strong>This organisation is suspended.</strong> Programmes, reports and member lists are paused.
              Contact partners@anixihealth.com to restore access.
            </div>
          ) : null}
          {org.status === 'active'
            ? planNotices(org).map((notice) => (
                <div
                  key={notice.title}
                  role="status"
                  className={`no-print border-b px-4 py-3 text-sm sm:px-8 ${
                    notice.tone === 'warning'
                      ? 'border-amber-200 bg-amber-50 text-amber-900'
                      : 'border-sky-200 bg-sky-50 text-sky-900'
                  }`}
                >
                  <strong>{notice.title}.</strong> {notice.body}
                </div>
              ))
            : null}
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
  const { user } = useAuth();
  const items = navFor(org);
  const [openMenus, setOpenMenus] = useState<Record<string, boolean>>({});
  const pinned = items.filter((item) => item.key === 'overview');
  const menus = [
    {
      id: 'care',
      label: 'Programmes',
      items: items.filter((item) =>
        ['programmes', 'screenings', 'eligibility', 'outcomes', 'occupational', 'care'].includes(item.key),
      ),
    },
    {
      id: 'org',
      label: 'Organisation',
      items: items.filter((item) => ['team', 'reports', 'audit', 'settings'].includes(item.key)),
    },
  ].filter((menu) => menu.items.length > 0);

  return (
    <div className="flex min-h-0 flex-1 flex-col p-4">
      <div className="shrink-0">
      <Link to={`/o/${org.id}`} onClick={onNavigate} className="mb-5 hidden border-b border-white/10 pb-4 lg:block" aria-label="Overview">
        <AnixiLogo variant="sidebar" subtitle="Partners" linkTo={null} />
      </Link>
      <div className="rounded-xl border border-white/15 bg-white/10 p-3 backdrop-blur-sm">
        <p className="truncate text-sm font-semibold text-white" title={org.name}>
          {org.name}
        </p>
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full bg-white/20 px-2 py-0.5 font-medium text-white">{KIND_SHORT[org.kind]}</span>
          <span className="text-white/75">{ROLE_LABELS[org.myRole] ?? org.myRole}</span>
        </div>
        {orgs.length > 1 ? (
          <div className="mt-3">
            <label htmlFor="org-switcher" className="sr-only">
              Switch organisation
            </label>
            <select
              id="org-switcher"
              className="input py-1.5 text-xs text-anixi-ink"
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
      </div>
      <nav aria-label="Organisation" className="mt-5 min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5">
        <ul className="space-y-1">
          {pinned.map((item) => (
            <li key={item.key}>
              <NavLink
                to={item.path ? `/o/${org.id}/${item.path}` : `/o/${org.id}`}
                end={item.path === ''}
                onClick={onNavigate}
                className={({ isActive }) =>
                  `block rounded-[10px] px-3.5 py-2.5 text-[14px] font-medium transition ${
                    isActive
                      ? 'bg-white text-[#344256] shadow-sm'
                      : 'text-white/90 hover:bg-white/15 hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            </li>
          ))}
        </ul>
        <div className="mt-3 space-y-1">
          {menus.map((menu) => {
            const open = Boolean(openMenus[menu.id]);
            return (
              <div key={menu.id}>
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenMenus((prev) => ({ ...prev, [menu.id]: !prev[menu.id] }))}
                  className="flex w-full items-center gap-2 rounded-[10px] px-3.5 py-2 text-left text-[10px] font-semibold uppercase tracking-wider text-white/55 hover:bg-white/10 hover:text-white/80"
                >
                  <span className="min-w-0 flex-1">{menu.label}</span>
                  <svg
                    viewBox="0 0 20 20"
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
                    aria-hidden
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 0 1 1.06.02L10 11.17l3.71-3.94a.75.75 0 1 1 1.08 1.04l-4.25 4.5a.75.75 0 0 1-1.08 0l-4.25-4.5a.75.75 0 0 1 .02-1.06Z"
                      clipRule="evenodd"
                    />
                  </svg>
                </button>
                {open ? (
                  <ul className="mt-0.5 space-y-0.5 border-l border-white/15 ml-[1.15rem] pl-1.5">
                    {menu.items.map((item) => (
                      <li key={item.key}>
                        <NavLink
                          to={`/o/${org.id}/${item.path}`}
                          onClick={onNavigate}
                          className={({ isActive }) =>
                            `block rounded-[10px] px-3 py-2 text-[14px] font-medium transition ${
                              isActive
                                ? 'bg-white text-[#344256] shadow-sm'
                                : 'text-white/90 hover:bg-white/15 hover:text-white'
                            }`
                          }
                        >
                          {item.label}
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      </nav>
      <div className="mt-4 shrink-0 border-t border-white/15 pt-4">
        <p className="truncate text-sm font-medium text-white">{user?.display_name || user?.email}</p>
        {user?.display_name ? <p className="truncate text-xs text-white/70">{user.email}</p> : null}
        <SignOutButton
          className="mt-3 w-full justify-center border-white/25 bg-white/10 text-white shadow-none hover:border-white/35 hover:bg-white/15 hover:text-white"
        />
      </div>
    </div>
  );
}
