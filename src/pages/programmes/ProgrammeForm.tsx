import { useState, type FormEvent } from 'react';
import type { Organization, Programme, ProgrammeKind } from '../../services/types';
import { KIND_MIN_TIER, kindAllowed, upgradeHint } from '../../lib/plan';
import { CONDITIONS, ENROLMENT_MODE_LABELS, PROGRAMME_KIND_LABELS } from '../../lib/labels';
import {
  emptyProgrammeForm,
  programmeToForm,
  validateProgrammeForm,
  type ProgrammeFormState,
} from '../../lib/programmeForm';
import { Banner, FormError } from '../../components/Feedback';

export function ProgrammeForm({
  org,
  programme,
  busy,
  error,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  org: Organization;
  programme: Programme | null;
  busy: boolean;
  error: unknown;
  submitLabel: string;
  onSubmit: (form: ProgrammeFormState) => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState<ProgrammeFormState>(() => (programme ? programmeToForm(programme) : formForPlan(org)));
  const [localError, setLocalError] = useState<string | null>(null);
  const locked = programme?.status === 'active';
  const isInsurer = org.kind === 'insurer';

  const update = <K extends keyof ProgrammeFormState>(key: K, value: ProgrammeFormState[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const problem = validateProgrammeForm(form);
    setLocalError(problem);
    if (!problem) onSubmit(form);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-4">
      {locked ? (
        <Banner tone="info" title="This programme is live">
          Patients agreed to these terms when they joined, so only the description and end date can change here. To
          change what is covered, contact partners@anixihealth.com.
        </Banner>
      ) : null}
      {programme?.status === 'pending_activation' ? (
        <Banner tone="warning">Anixi is reviewing this programme. Changes you save now are what Anixi will activate.</Banner>
      ) : null}

      <section className="card space-y-4">
        <h2 className="text-base font-semibold text-anixi-green">About the programme</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="name" className="label">
              Name <span className="text-red-700">*</span>
            </label>
            <input id="name" className="input" required disabled={locked} value={form.name} onChange={(e) => update('name', e.target.value)} />
          </div>
          <div>
            <label htmlFor="kind" className="label">
              Type
            </label>
            <select id="kind" className="input" disabled={locked} value={form.kind} onChange={(e) => update('kind', e.target.value as ProgrammeFormState['kind'])}>
              {(Object.entries(PROGRAMME_KIND_LABELS) as [ProgrammeKind, string][]).map(([value, label]) => (
                <option key={value} value={value} disabled={!kindAllowed(org, value) && value !== form.kind}>
                  {kindAllowed(org, value) ? label : `${label} (Tier ${KIND_MIN_TIER[value]})`}
                </option>
              ))}
            </select>
            {!kindAllowed(org, form.kind) ? (
              <p className="mt-1 text-xs text-amber-800">{upgradeHint(KIND_MIN_TIER[form.kind])}</p>
            ) : null}
          </div>
        </div>
        <div>
          <label htmlFor="description" className="label">
            Description
          </label>
          <textarea
            id="description"
            rows={4}
            className="input"
            aria-describedby="description-help"
            value={form.description}
            onChange={(e) => update('description', e.target.value)}
          />
          <p id="description-help" className="help">
            Patients read this in the Anixi app before they join. Keep it short and plain.
          </p>
        </div>
        <fieldset disabled={locked}>
          <legend className="label">Conditions</legend>
          <div className="mt-1 grid gap-2 sm:grid-cols-3">
            {CONDITIONS.map((item) => (
              <label key={item.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-anixi-teal"
                  checked={form.conditions.includes(item.key)}
                  onChange={(e) =>
                    update(
                      'conditions',
                      e.target.checked ? [...form.conditions, item.key] : form.conditions.filter((key) => key !== item.key),
                    )
                  }
                />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>
      </section>

      <fieldset disabled={locked} className="card space-y-4">
        <legend className="sr-only">What is covered</legend>
        <h2 className="text-base font-semibold text-anixi-green">What is covered</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="flex flex-col gap-1 text-sm sm:col-span-2">
            <span>Ayah for enrolled Warriors</span>
            <select
              className="rounded-lg border border-anixi-mist px-3 py-2"
              value={form.patientTier}
              onChange={(e) => update('patientTier', e.target.value as ProgrammeFormState['patientTier'])}
            >
              <option value="none">No Ayah plan</option>
              <option value="plus">Plus</option>
              <option value="premium">Premium</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="accent-anixi-teal" checked={form.pharmacyDelivery} onChange={(e) => update('pharmacyDelivery', e.target.checked)} />
            Pharmacy delivery
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <NumberField id="teleconsultsPerYear" label="Teleconsults a year" value={form.teleconsultsPerYear} onChange={(v) => update('teleconsultsPerYear', v)} />
          <NumberField id="screeningsPerYear" label="Screenings a year" value={form.screeningsPerYear} onChange={(v) => update('screeningsPerYear', v)} />
          <NumberField
            id="mentalHealthSessionsPerYear"
            label="Mental health sessions a year"
            value={form.mentalHealthSessionsPerYear}
            onChange={(v) => update('mentalHealthSessionsPerYear', v)}
          />
        </div>
        <div>
          <label htmlFor="benefitNotes" className="label">
            Notes on cover
          </label>
          <textarea id="benefitNotes" rows={2} className="input" value={form.benefitNotes} onChange={(e) => update('benefitNotes', e.target.value)} />
        </div>
      </fieldset>

      <section className="card space-y-4">
        <h2 className="text-base font-semibold text-anixi-green">Joining and dates</h2>
        <fieldset disabled={locked}>
          <legend className="label">How Patients join</legend>
          <div className="mt-1 grid gap-2">
            {Object.entries(ENROLMENT_MODE_LABELS).map(([value, label]) => (
              <label key={value} className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  name="enrolmentMode"
                  className="accent-anixi-teal"
                  checked={form.enrolmentMode === value}
                  onChange={() => update('enrolmentMode', value as ProgrammeFormState['enrolmentMode'])}
                />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        {isInsurer ? (
          <label className="flex items-start gap-2 text-sm">
            <input
              type="checkbox"
              className="mt-1 accent-anixi-teal"
              disabled={locked}
              checked={form.offersCareManagement}
              onChange={(e) => update('offersCareManagement', e.target.checked)}
            />
            <span>
              Offer care management
              <span className="block text-xs text-anixi-muted">
                Patients can choose to let your care managers see their name and warning signs so you can follow up. It
                is optional for them and they can switch it off at any time.
              </span>
            </span>
          </label>
        ) : null}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="startsOn" className="label">
              Start date
            </label>
            <input id="startsOn" type="date" className="input" disabled={locked} value={form.startsOn} onChange={(e) => update('startsOn', e.target.value)} />
          </div>
          <div>
            <label htmlFor="endsOn" className="label">
              End date
            </label>
            <input id="endsOn" type="date" className="input" value={form.endsOn} onChange={(e) => update('endsOn', e.target.value)} />
          </div>
        </div>
      </section>

      <div className="form-sticky-actions">
        <FormError error={localError ?? error} />
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onCancel}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={busy}>
            {busy ? 'Saving' : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}

function NumberField({ id, label, value, onChange }: { id: string; label: string; value: string; onChange: (value: string) => void }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      <input id={id} type="number" min={0} max={365} step={1} inputMode="numeric" className="input" value={value} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

/** A new programme starts on a type the plan includes. */
function formForPlan(org: Organization): ProgrammeFormState {
  const form = emptyProgrammeForm();
  if (kindAllowed(org, form.kind)) return form;
  const first = org.plan?.programmeKinds[0];
  return first ? { ...form, kind: first } : form;
}
