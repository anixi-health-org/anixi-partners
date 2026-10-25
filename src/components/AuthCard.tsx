import type { ReactNode } from 'react';

export function AuthCard({ children, className = '' }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={`rounded-2xl border border-[#e4ebe6] bg-white shadow-[0_18px_50px_rgba(31,49,42,0.08)] ${className}`}
    >
      <div className="px-6 py-7 sm:px-8">{children}</div>
    </div>
  );
}
