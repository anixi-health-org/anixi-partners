import type { ReactNode } from 'react';

/** White card shell matching anixi-portal `/join` and register pages. */
export function JoinAuthCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-gray-100 bg-white px-5 py-5 shadow-lg sm:px-6 sm:py-6 ${className}`}
    >
      {children}
    </div>
  );
}
