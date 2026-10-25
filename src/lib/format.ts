const dateFormat = new Intl.DateTimeFormat('en-ZA', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'Africa/Johannesburg',
});
const dateTimeFormat = new Intl.DateTimeFormat('en-ZA', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Africa/Johannesburg',
});
const monthFormat = new Intl.DateTimeFormat('en-ZA', { month: 'short', timeZone: 'UTC' });

function parse(value: string | null | undefined): Date | null {
  if (!value) return null;
  // Date-only values are calendar days, not instants.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function formatDate(value: string | null | undefined, fallback = 'Not set'): string {
  const date = parse(value);
  return date ? dateFormat.format(date) : fallback;
}

export function formatDateTime(value: string | null | undefined, fallback = 'Never'): string {
  const date = parse(value);
  return date ? dateTimeFormat.format(date) : fallback;
}

/** "2026-05" -> "May" */
export function formatMonth(value: string): string {
  const date = parse(`${value}-01`);
  return date ? monthFormat.format(date) : value;
}
