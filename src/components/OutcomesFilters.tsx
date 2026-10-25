import { PERIODS } from '../lib/outcomeMetrics';
import type { Programme } from '../services/types';

export function OutcomesFilters({
  programmes,
  programmeId,
  days,
  onProgramme,
  onDays,
}: {
  programmes: Programme[];
  programmeId: string;
  days: number;
  onProgramme: (id: string) => void;
  onDays: (days: number) => void;
}) {
  const reportable = programmes.filter((p) => p.status !== 'draft');
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="sm:w-64">
        <label htmlFor="filter-programme" className="label">
          Programme
        </label>
        <select id="filter-programme" className="input" value={programmeId} onChange={(e) => onProgramme(e.target.value)}>
          <option value="">All programmes</option>
          {reportable.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
      </div>
      <div className="sm:w-48">
        <label htmlFor="filter-period" className="label">
          Period
        </label>
        <select id="filter-period" className="input" value={days} onChange={(e) => onDays(Number(e.target.value))}>
          {PERIODS.map((p) => (
            <option key={p.days} value={p.days}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
