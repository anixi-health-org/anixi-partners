import { useState, type ReactNode } from 'react';

/** Two-step destructive button: first click asks, second click does it. Escape or Cancel backs out. */
export function ConfirmButton({
  onConfirm,
  children,
  confirmLabel = 'Yes, remove',
  disabled,
  ariaLabel,
}: {
  onConfirm: () => void;
  children: ReactNode;
  confirmLabel?: string;
  disabled?: boolean;
  ariaLabel?: string;
}) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" className="btn-danger" disabled={disabled} aria-label={ariaLabel} onClick={() => setAsking(true)}>
        {children}
      </button>
    );
  }
  return (
    <span className="inline-flex gap-2" onKeyDown={(event) => event.key === 'Escape' && setAsking(false)}>
      <button
        type="button"
        className="btn-danger border-red-300 bg-red-600 text-white hover:bg-red-700"
        disabled={disabled}
        autoFocus
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
      >
        {confirmLabel}
      </button>
      <button type="button" className="btn-ghost" onClick={() => setAsking(false)}>
        Cancel
      </button>
    </span>
  );
}
