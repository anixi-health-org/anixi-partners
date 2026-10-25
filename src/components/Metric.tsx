import type { MetricCell } from '../services/types';
import { formatMetric, type BaseUnit, type MetricFormat } from '../lib/suppression';
import { InfoTip } from './Tooltip';

export function MetricValue({
  cell,
  format,
  minCohortSize,
}: {
  cell: MetricCell | null | undefined;
  format: MetricFormat;
  minCohortSize: number;
}) {
  const shown = formatMetric(cell, format, minCohortSize);
  if (shown.hidden) {
    return (
      <InfoTip text={shown.hint ?? ''}>
        <span className="text-sm font-medium text-anixi-muted">{shown.text}</span>
      </InfoTip>
    );
  }
  return <span className="tabular-nums">{shown.text}</span>;
}

export function MetricTile({
  label,
  cell,
  format,
  minCohortSize,
  help,
  unit,
}: {
  label: string;
  cell: MetricCell | null | undefined;
  format: MetricFormat;
  minCohortSize: number;
  help?: string;
  unit?: BaseUnit;
}) {
  const shown = formatMetric(cell, format, minCohortSize, unit);
  return (
    <div className="rounded-xl border border-anixi-line bg-white p-4">
      <p className="text-sm text-anixi-muted">{label}</p>
      <div className={`mt-1 ${shown.hidden ? '' : 'text-2xl font-semibold text-anixi-green'}`}>
        <MetricValue cell={cell} format={format} minCohortSize={minCohortSize} />
      </div>
      {!shown.hidden && shown.hint ? <p className="mt-1 text-xs text-anixi-muted">{shown.hint}</p> : null}
      {help ? <p className="mt-1 text-xs text-anixi-muted">{help}</p> : null}
    </div>
  );
}
