import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { Banner, FormError } from '../../components/Feedback';
import { updateOrganization, type OrganizationProfileInput } from '../../services/organizations';
import { can } from '../../lib/permissions';
import { INDUSTRIES, KIND_LABELS, ORG_STATUS_LABELS, ROLE_LABELS } from '../../lib/labels';
import { countryName, regionsFor } from '../../lib/country';
import { planLabel } from '../../lib/plan';
import { formatNumber } from '../../lib/suppression';
import { formatDate } from '../../lib/format';
import type { Organization } from '../../services/types';
import { TwoStepCard } from './TwoStepCard';

export function SettingsPage() {
  const org = useOrg();
  const canEdit = can(org, 'manageOrganization');
  return (
    <div>
      <PageHeader title="Settings" description={`Organisation details for ${org.name}. Your role: ${ROLE_LABELS[org.myRole] ?? org.myRole}.`} />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ProfileForm key={`${org.id}-${org.name}-${org.website}`} org={org} canEdit={canEdit} />
        </div>
        <div className="space-y-6">
          <PlanCard org={org} />
          <Agreement org={org} />
          <TwoStepCard />
        </div>
      </div>
    </div>
  );
}

function ProfileForm({ org, canEdit }: { org: Organization; canEdit: boolean }) {
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    name: org.name,
    legalName: org.legalName ?? '',
    industry: org.industry ?? '',
    province: org.province ?? '',
    city: org.city ?? '',
    billingEmail: org.billingEmail ?? '',
    website: org.website ?? '',
  });
  const save = useMutation({
    mutationFn: (input: OrganizationProfileInput) => updateOrganization(org.id, input),
    onSuccess: async (updated) => {
      queryClient.setQueryData<Organization[]>(['mine'], (current) =>
        current?.map((item) => (item.id === updated.id ? updated : item)),
      );
      await queryClient.invalidateQueries({ queryKey: ['mine'] });
    },
  });
  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    save.mutate({
      name: form.name.trim(),
      legalName: form.legalName.trim(),
      industry: form.industry.trim(),
      province: form.province,
      city: form.city.trim(),
      billingEmail: form.billingEmail.trim(),
      website: form.website.trim(),
    });
  }

  return (
    <form onSubmit={onSubmit} className="card space-y-4" aria-labelledby="profile-heading">
      <h2 id="profile-heading" className="text-base font-semibold text-anixi-green">
        Organisation profile
      </h2>
      {!canEdit ? <p className="text-sm text-anixi-muted">Only an owner can change these details.</p> : null}
      <fieldset disabled={!canEdit} className="grid gap-4 sm:grid-cols-2">
        <legend className="sr-only">Organisation profile</legend>
        <Field id="org-name" label="Name">
          <input id="org-name" className="input" required value={form.name} onChange={set('name')} />
        </Field>
        <Field id="org-legal" label="Registered legal name">
          <input id="org-legal" className="input" value={form.legalName} onChange={set('legalName')} />
        </Field>
        <Field id="org-industry" label="Industry">
          <input id="org-industry" className="input" list="org-industries" value={form.industry} onChange={set('industry')} />
          <datalist id="org-industries">
            {INDUSTRIES.map((item) => (
              <option key={item} value={item} />
            ))}
          </datalist>
        </Field>
        <Field id="org-website" label="Website">
          <input id="org-website" type="url" className="input" value={form.website} onChange={set('website')} />
        </Field>
        <Field id="org-province" label={regionsFor(org.country).label}>
          <select id="org-province" className="input" value={form.province} onChange={set('province')}>
            <option value="">Not set</option>
            {regionsFor(org.country).options.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </Field>
        <Field id="org-city" label="City or town">
          <input id="org-city" className="input" value={form.city} onChange={set('city')} />
        </Field>
        <Field id="org-billing" label="Billing email">
          <input id="org-billing" type="email" className="input" value={form.billingEmail} onChange={set('billingEmail')} />
        </Field>
      </fieldset>
      <FormError error={save.error} />
      {save.isSuccess ? <Banner tone="success" role="status">Saved.</Banner> : null}
      {canEdit ? (
        <div className="flex justify-end">
          <button type="submit" className="btn-primary" disabled={save.isPending || !form.name.trim()}>
            {save.isPending ? 'Saving' : 'Save changes'}
          </button>
        </div>
      ) : null}
    </form>
  );
}

function Agreement({ org }: { org: Organization }) {
  return (
    <section className="card" aria-labelledby="agreement-heading">
      <h2 id="agreement-heading" className="text-base font-semibold text-anixi-green">
        Agreement and privacy
      </h2>
      <dl className="mt-3 space-y-3 text-sm">
        <Row label="Status" value={ORG_STATUS_LABELS[org.status] ?? org.status} />
        <Row label="Partner type" value={KIND_LABELS[org.kind]} />
        <Row label="Country" value={countryName(org.country)} />
        {org.kind === 'insurer' ? <Row label="Medical scheme" value={org.medicalSchemeName ?? 'Not linked'} /> : null}
        <Row label="Registration number" value={org.registrationNumber ?? 'Not recorded'} />
        <Row label="Data processing agreement signed" value={formatDate(org.dpaSignedAt, 'Not recorded')} />
        <Row label="Agreement version" value={org.dpaVersion ?? 'Not recorded'} />
        <Row label="Contract start" value={formatDate(org.contractStart)} />
        <Row label="Contract end" value={formatDate(org.contractEnd)} />
        <Row label="Minimum group size" value={`${org.minCohortSize} people`} />
      </dl>
      <p className="mt-4 text-xs text-anixi-muted">
        Anixi hides any number describing fewer than {org.minCohortSize} people. These details are managed by Anixi.
        Contact partners@anixihealth.com to change them.
      </p>
    </section>
  );
}

function PlanCard({ org }: { org: Organization }) {
  const plan = org.plan;
  const label = planLabel(org);
  if (!plan || !label) return null;
  return (
    <section className="card" aria-labelledby="plan-heading">
      <h2 id="plan-heading" className="text-base font-semibold text-anixi-green">
        Your plan
      </h2>
      <dl className="mt-3 space-y-3 text-sm">
        <Row label="Service tier" value={label} />
        <Row
          label="Coverage band"
          value={plan.band ? `Band ${plan.band.code} ${plan.band.name}` : 'Not recorded'}
        />
        <Row
          label="Contracted employees"
          value={plan.contractedEmployees !== null ? formatNumber(plan.contractedEmployees) : 'Not recorded'}
        />
        <Row
          label="Eligible employees on your lists"
          value={
            plan.headcountCap !== null
              ? `${formatNumber(plan.eligibleCount)} of ${formatNumber(plan.headcountCap)}`
              : formatNumber(plan.eligibleCount)
          }
        />
        {plan.serviceEndsOn ? (
          <Row label={plan.isPilot ? 'Pilot ends' : 'Service ends'} value={formatDate(plan.serviceEndsOn)} />
        ) : null}
      </dl>
      <p className="mt-4 text-xs text-anixi-muted">
        Your plan is set by Anixi. Contact partners@anixihealth.com to change it.
      </p>
    </section>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-anixi-muted">{label}</dt>
      <dd className="font-medium text-anixi-ink">{value}</dd>
    </div>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
      </label>
      {children}
    </div>
  );
}
