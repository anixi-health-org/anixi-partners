import type { ReactNode } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../auth/useAuth';
import { Brand } from './Brand';

export function AuthLayout({ title, subtitle, children, wide = false }: { title: string; subtitle?: ReactNode; children: ReactNode; wide?: boolean }) {
  return (
    <div className="min-h-full bg-anixi-page">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <header className="mx-auto flex max-w-5xl items-center justify-between px-4 py-5">
        <Link to="/" aria-label="Anixi for Partners home">
          <Brand />
        </Link>
        <SignedInActions />
      </header>
      <main id="main" className={`mx-auto px-4 pb-16 ${wide ? 'max-w-3xl' : 'max-w-md'}`}>
        <div className="card p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-anixi-green">{title}</h1>
          {subtitle ? <div className="mt-2 text-sm text-anixi-muted">{subtitle}</div> : null}
          <div className="mt-6">{children}</div>
        </div>
        <p className="mt-6 text-center text-xs text-anixi-muted">
          Anixi Health keeps clinical data in South Africa and shares only what Warriors agree to share.
        </p>
      </main>
    </div>
  );
}

function SignedInActions() {
  const { status, user, signOut } = useAuth();
  const navigate = useNavigate();
  if (status !== 'signedIn' || !user) return null;
  return (
    <div className="flex items-center gap-3 text-sm">
      <span className="hidden max-w-[16rem] truncate text-anixi-muted sm:inline">{user.email}</span>
      <button
        type="button"
        className="btn-ghost"
        onClick={async () => {
          await signOut();
          navigate('/login', { replace: true });
        }}
      >
        Sign out
      </button>
    </div>
  );
}
