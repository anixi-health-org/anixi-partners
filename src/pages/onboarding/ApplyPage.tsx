import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import { AuthLayout } from '../../components/AuthLayout';
import { FormError, LoadingBlock } from '../../components/Feedback';
import { fetchMedicalSchemes, fetchMyApplication, submitApplication } from '../../services/applications';
import type { Application, ApplicationInput, OrgKind } from '../../services/types';
import { CONDITIONS, INDUSTRIES, PROVINCES } from '../../lib/labels';

export function ApplyPage() {
  const application = useQuery({ queryKey: ['application'], queryFn: fetchMyApplication });
  if (application.isPending) {
    return (
      <AuthLayout title="Partner with Anixi" wide>
        <LoadingBlock />
      </AuthLayout>
    );
  }
  if (application.data?.status === 'pending') return <Navigate to="/application" replace />;
  return <ApplyForm previous={application.data ?? null} />;
}

function ApplyForm({ previous }: { previous: Application | null }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const initialKind: OrgKind =
    previous?.kind ?? (user?.joinIntent === 'corporate_partner' ? 'employer' : 'insurer');
  const [kind, setKind] = useState<OrgKind>(initialKind);
  const [form, setForm] = useState({
    organizationName: previous?.organizationName ?? '',
    legalName: previous?.legalName ?? '',
    registrationNumber: previous?.registrationNumber ?? '',
    medicalSchemeId: previous?.medicalSchemeId ?? '',
    industry: previous?.industry ?? '',
    coveredLives: previous?.coveredLives != null ? String(previous.coveredLives) : '',
    province: previous?.province ?? '',
    city: previous?.city ?? '',
    contactName: previous?.contactName ?? user?.display_name ?? '',
    contactEmail: previous?.contactEmail ?? user?.email ?? '',
    contactPhone: previous?.contactPhone ?? '',
    website: previous?.website ?? '',
    notes: previous?.notes ?? '',
  });
  const [interests, setInterests] = useState<string[]>(previous?.interests ?? []);
  const schemes = useQuery({
    queryKey: ['schemes'],
    queryFn: fetchMedicalSchemes,
    enabled: kind === 'insurer',
    staleTime: 60 * 60 * 1000,
  });
  const submit = useMutation({
    mutationFn: (input: ApplicationInput) => submitApplication(input),
    onSuccess: (app) => {
      queryClient.setQueryData(['application'], app);
      navigate('/application', { replace: true });
    },
  });

  const set = (key: keyof typeof form) => (event: { target: { value: string } }) =>
    setForm((current) => ({ ...current, [key]: event.target.value }));

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    const lives = form.coveredLives.trim() === '' ? null : Number(form.coveredLives);
    submit.mutate({
      kind,
      organizationName: form.organizationName.trim(),
      legalName: form.legalName.trim(),
      registrationNumber: form.registrationNumber.trim(),
      medicalSchemeId: kind === 'insurer' ? form.medicalSchemeId : undefined,
      industry: kind === 'employer' ? form.industry.trim() : undefined,
      coveredLives: lives !== null && Number.isFinite(lives) ? lives : null,
      province: form.province,
      city: form.city.trim(),
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      website: form.website.trim(),
      interests,
      notes: form.notes.trim(),
    });
  }

  const isInsurer = kind === 'insurer';
  return (
    <AuthLayout
      wide
      title={previous?.status === 'rejected' ? 'Apply again' : 'Partner with Anixi'}
      subtitle="Tell us about your organisation. Our partnerships team checks every application and usually replies within two working days."
    >
      <form onSubmit={onSubmit} className="space-y-6">
        <fieldset>
          <legend className="label">Organisation type</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-2">
            {(['insurer', 'employer'] as OrgKind[]).map((option) => (
              <label
                key={option}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm focus-within:ring-2 focus-within:ring-anixi-teal ${
                  kind === option ? 'border-anixi-teal bg-anixi-mint' : 'border-anixi-line'
                }`}
              >
                <input type="radio" name="kind" className="accent-anixi-teal" checked={kind === option} onChange={() => setKind(option)} />
                <span className="font-medium">{option === 'insurer' ? 'Insurance (scheme or insurer)' : 'Corporate (employer)'}</span>
              </label>
            ))}
          </div>
        </fieldset>

        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-base font-semibold text-anixi-green sm:col-span-2">Organisation</h2>
          <Field id="organizationName" label="Organisation name" required>
            <input id="organizationName" className="input" required value={form.organizationName} onChange={set('organizationName')} />
          </Field>
          <Field id="legalName" label="Registered legal name">
            <input id="legalName" className="input" value={form.legalName} onChange={set('legalName')} />
          </Field>
          <Field
            id="registrationNumber"
            label={isInsurer ? 'CMS or FSCA registration number' : 'CIPC registration number'}
            help={isInsurer ? 'Medical schemes: your Council for Medical Schemes number.' : 'For example 2015/123456/07.'}
          >
            <input id="registrationNumber" className="input" value={form.registrationNumber} onChange={set('registrationNumber')} />
          </Field>
          {isInsurer ? (
            <Field id="medicalSchemeId" label="Medical scheme" help={schemes.isError ? 'We could not load the scheme list. You can still apply.' : 'The scheme your members belong to, if you are one.'}>
              <select id="medicalSchemeId" className="input" value={form.medicalSchemeId} onChange={set('medicalSchemeId')}>
                <option value="">{schemes.isPending ? 'Loading schemes' : 'Not a medical scheme / not listed'}</option>
                {(schemes.data ?? []).map((scheme) => (
                  <option key={scheme.id} value={scheme.id}>
                    {scheme.name}
                  </option>
                ))}
              </select>
            </Field>
          ) : (
            <Field id="industry" label="Industry">
              <input id="industry" className="input" list="industry-options" value={form.industry} onChange={set('industry')} />
              <datalist id="industry-options">
                {INDUSTRIES.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>
            </Field>
          )}
          <Field id="coveredLives" label={isInsurer ? 'Members covered' : 'Employees covered'} help="An estimate is fine.">
            <input id="coveredLives" type="number" min={0} inputMode="numeric" className="input" value={form.coveredLives} onChange={set('coveredLives')} />
          </Field>
          <Field id="website" label="Website">
            <input id="website" type="url" className="input" placeholder="https://" value={form.website} onChange={set('website')} />
          </Field>
          <Field id="province" label="Province">
            <select id="province" className="input" value={form.province} onChange={set('province')}>
              <option value="">Choose a province</option>
              {PROVINCES.map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </Field>
          <Field id="city" label="City or town">
            <input id="city" className="input" value={form.city} onChange={set('city')} />
          </Field>
        </section>

        <section className="grid gap-4 sm:grid-cols-2">
          <h2 className="text-base font-semibold text-anixi-green sm:col-span-2">Contact person</h2>
          <Field id="contactName" label="Name">
            <input id="contactName" className="input" autoComplete="name" value={form.contactName} onChange={set('contactName')} />
          </Field>
          <Field id="contactEmail" label="Email">
            <input id="contactEmail" type="email" className="input" autoComplete="email" value={form.contactEmail} onChange={set('contactEmail')} />
          </Field>
          <Field id="contactPhone" label="Phone">
            <input id="contactPhone" type="tel" className="input" autoComplete="tel" value={form.contactPhone} onChange={set('contactPhone')} />
          </Field>
        </section>

        <fieldset>
          <legend className="text-base font-semibold text-anixi-green">Programme areas you are interested in</legend>
          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            {CONDITIONS.map((item) => (
              <label key={item.key} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  className="accent-anixi-teal"
                  checked={interests.includes(item.key)}
                  onChange={(event) =>
                    setInterests((current) =>
                      event.target.checked ? [...current, item.key] : current.filter((key) => key !== item.key),
                    )
                  }
                />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>

        <Field id="notes" label="Anything else we should know?">
          <textarea id="notes" rows={4} className="input" value={form.notes} onChange={set('notes')} />
        </Field>

        <FormError error={submit.error} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-anixi-muted">
            Before approval we ask you to sign a data processing agreement. Partners never receive data for underwriting.
          </p>
          <button type="submit" className="btn-primary" disabled={submit.isPending || !form.organizationName.trim()}>
            {submit.isPending ? 'Sending' : 'Send application'}
          </button>
        </div>
      </form>
    </AuthLayout>
  );
}

function Field({ id, label, help, required, children }: { id: string; label: string; help?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="label">
        {label}
        {required ? <span className="text-red-700"> *</span> : null}
      </label>
      {children}
      {help ? <p className="help">{help}</p> : null}
    </div>
  );
}
