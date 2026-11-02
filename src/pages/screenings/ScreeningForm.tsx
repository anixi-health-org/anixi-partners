import { useId, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Banner, FormError, Spinner } from '../../components/Feedback';
import { fetchPublicClinics } from '../../services/screenings';
import type { Programme, ScreeningEvent } from '../../services/types';
import {
  SCREENING_TESTS,
  clinicLabel,
  emptyScreeningForm,
  filterClinics,
  screeningToForm,
  toggleTest,
  validateScreeningForm,
  type ScreeningFormState,
} from '../../lib/screenings';

export function ScreeningForm({
  event,
  programmes,
  fixedProgrammeId,
  busy,
  error,
  onSubmit,
  onCancel,
}: {
  event: ScreeningEvent | null;
  /** Programmes a new day can belong to. Ignored when editing or when the programme is fixed. */
  programmes: Programme[];
  fixedProgrammeId: string | null;
  busy: boolean;
  error: unknown;
  onSubmit: (form: ScreeningFormState, programmeId: string) => void;
  onCancel: () => void;
}) {
  const ids = useId();
  const [form, setForm] = useState<ScreeningFormState>(() => (event ? screeningToForm(event) : emptyScreeningForm()));
  const [programmeId, setProgrammeId] = useState(() => event?.programmeId ?? fixedProgrammeId ?? programmes[0]?.id ?? '');
  const [localError, setLocalError] = useState<string | null>(null);
  const published = event?.status === 'published';
  const chooseProgramme = !event && !fixedProgrammeId;

  const update = <K extends keyof ScreeningFormState>(key: K, value: ScreeningFormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const problem = !programmeId ? 'Choose a programme.' : validateScreeningForm(form);
    setLocalError(problem);
    if (!problem) onSubmit(form, programmeId);
  }

  const field = (name: string) => `${ids}-${name}`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4" aria-label={event ? `Edit ${event.name}` : 'New screening day'}>
      {published ? (
        <Banner tone="info">
          Invitations went out with these tests and this clinic, so they are locked. To change them, cancel this day and
          create a new one.
        </Banner>
      ) : null}
      <div className="grid gap-4 sm:grid-cols-2">
        {chooseProgramme ? (
          <div className="sm:col-span-2">
            <label htmlFor={field('programme')} className="label">
              Programme <span className="text-red-700">*</span>
            </label>
            <select
              id={field('programme')}
              className="input"
              value={programmeId}
              onChange={(e) => setProgrammeId(e.target.value)}
            >
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
            <p className="help">Every Warrior in this programme is invited when you publish.</p>
          </div>
        ) : null}
        <div>
          <label htmlFor={field('name')} className="label">
            Name <span className="text-red-700">*</span>
          </label>
          <input
            id={field('name')}
            className="input"
            required
            maxLength={160}
            value={form.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="For example, Head office wellness day"
          />
        </div>
        <div>
          <label htmlFor={field('location')} className="label">
            Where <span className="text-red-700">*</span>
          </label>
          <input
            id={field('location')}
            className="input"
            required
            maxLength={255}
            value={form.location}
            onChange={(e) => update('location', e.target.value)}
            placeholder="Building, floor or address"
          />
        </div>
      </div>

      <fieldset>
        <legend className="label">
          Tests <span className="text-red-700">*</span>
        </legend>
        <div className="mt-1 grid gap-2 sm:grid-cols-2">
          {SCREENING_TESTS.map((test) => (
            <label key={test.key} className="flex min-h-11 items-center gap-2 rounded-xl border border-anixi-line bg-white px-3 py-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4"
                disabled={published}
                checked={form.tests.includes(test.key)}
                onChange={() => update('tests', toggleTest(form.tests, test.key))}
              />
              {test.label}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        <div>
          <label htmlFor={field('starts')} className="label">
            Starts <span className="text-red-700">*</span>
          </label>
          <input
            id={field('starts')}
            type="datetime-local"
            className="input"
            required
            value={form.startsAt}
            onChange={(e) => update('startsAt', e.target.value)}
            aria-describedby={field('time-help')}
          />
        </div>
        <div>
          <label htmlFor={field('ends')} className="label">
            Ends (optional)
          </label>
          <input
            id={field('ends')}
            type="datetime-local"
            className="input"
            value={form.endsAt}
            onChange={(e) => update('endsAt', e.target.value)}
            aria-describedby={field('time-help')}
          />
        </div>
        <div>
          <label htmlFor={field('capacity')} className="label">
            Places (optional)
          </label>
          <input
            id={field('capacity')}
            type="number"
            inputMode="numeric"
            min={1}
            step={1}
            className="input"
            value={form.capacity}
            onChange={(e) => update('capacity', e.target.value)}
          />
        </div>
      </div>
      <p id={field('time-help')} className="help">
        Times are South African time. Leave places empty for no limit.
      </p>

      <ClinicPicker
        id={field('clinic')}
        locked={published}
        practiceId={form.practiceId}
        practiceName={form.practiceName}
        onChoose={(id, name) => setForm((current) => ({ ...current, practiceId: id, practiceName: name }))}
      />

      <FormError error={localError ?? error} />
      <div className="flex flex-wrap gap-2">
        <button type="submit" className="btn-primary" disabled={busy}>
          {busy ? 'Saving' : event ? 'Save changes' : 'Save as draft'}
        </button>
        <button type="button" className="btn-secondary" onClick={onCancel} disabled={busy}>
          Back
        </button>
      </div>
    </form>
  );
}

function ClinicPicker({
  id,
  locked,
  practiceId,
  practiceName,
  onChoose,
}: {
  id: string;
  locked: boolean;
  practiceId: string;
  practiceName: string;
  onChoose: (id: string, name: string) => void;
}) {
  const [search, setSearch] = useState('');
  const [picking, setPicking] = useState(!practiceId);
  const clinics = useQuery({
    queryKey: ['public-clinics'],
    queryFn: fetchPublicClinics,
    enabled: picking && !locked,
    staleTime: 5 * 60 * 1000,
  });
  const results = clinics.data ? filterClinics(clinics.data, search) : [];

  return (
    <fieldset>
      <legend className="label">Clinic that records results</legend>
      <p className="help">Needed before you publish. The clinic sees only the Warriors who accept the invitation.</p>
      {practiceId && (!picking || locked) ? (
        <div className="mt-2 flex flex-wrap items-center gap-2 rounded-xl border border-anixi-line bg-white px-3 py-2 text-sm">
          <span className="min-w-0 flex-1 break-words text-anixi-ink">{practiceName || 'Chosen clinic'}</span>
          {!locked ? (
            <>
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setPicking(true)}>
                Change
              </button>
              <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => onChoose('', '')}>
                Remove
              </button>
            </>
          ) : null}
        </div>
      ) : null}
      {!locked && (picking || !practiceId) ? (
        <div className="mt-2 space-y-2">
          <label htmlFor={id} className="sr-only">
            Find a clinic
          </label>
          <input
            id={id}
            type="search"
            className="input"
            placeholder="Search by clinic name, city or practice number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          {clinics.isPending ? <Spinner label="Loading clinics" /> : null}
          {clinics.isError ? <FormError error={clinics.error} /> : null}
          {clinics.data && results.length === 0 ? (
            <p className="text-sm text-anixi-muted">
              {clinics.data.length === 0
                ? 'No clinics are listed in the Anixi directory yet. Contact partners@anixihealth.com to add one.'
                : 'No clinic matches that search. Try a shorter name or the city.'}
            </p>
          ) : null}
          {results.length ? (
            <ul className="max-h-64 divide-y divide-anixi-line overflow-y-auto rounded-xl border border-anixi-line bg-white" aria-label="Clinics">
              {results.map((clinic) => (
                <li key={clinic.id}>
                  <button
                    type="button"
                    aria-pressed={clinic.id === practiceId}
                    className={`w-full px-3 py-2.5 text-left text-sm hover:bg-anixi-mint focus-visible:bg-anixi-mint ${
                      clinic.id === practiceId ? 'font-semibold text-anixi-green' : 'text-anixi-ink'
                    }`}
                    onClick={() => {
                      onChoose(clinic.id, clinicLabel(clinic));
                      setPicking(false);
                      setSearch('');
                    }}
                  >
                    {clinicLabel(clinic)}
                    {clinic.bhfPracticeNumber ? (
                      <span className="block text-xs font-normal text-anixi-muted">Practice number {clinic.bhfPracticeNumber}</span>
                    ) : null}
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          {practiceId ? (
            <button type="button" className="btn-ghost px-3 py-1.5 text-xs" onClick={() => setPicking(false)}>
              Keep {practiceName || 'the chosen clinic'}
            </button>
          ) : null}
        </div>
      ) : null}
    </fieldset>
  );
}
