import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '../../auth/useAuth';
import { FormError, LoadingBlock } from '../../components/Feedback';
import { OnboardingPanel, PartnerOnboardingShell } from '../../components/onboarding/PartnerOnboardingShell';
import { fetchMedicalSchemes, fetchMyApplication, submitApplication } from '../../services/applications';
import type { Application, ApplicationInput, OrgKind } from '../../services/types';
import { CONDITIONS, INDUSTRIES } from '../../lib/labels';
import { COUNTRIES, countryName, regionsFor, registrationLabel } from '../../lib/country';
import { partnerKindLabel, resolvePartnerKind } from '../../lib/partnerKind';

export function ApplyPage() {
  const application = useQuery({ queryKey: ['application'], queryFn: fetchMyApplication });
  if (application.isPending) {
    return (
      <PartnerOnboardingShell currentStep={1} title="Loading your application">
        <OnboardingPanel>
          <LoadingBlock />
        </OnboardingPanel>
      </PartnerOnboardingShell>
    );
  }
  if (application.data?.status === 'pending') return <Navigate to="/application" replace />;
  return <ApplyForm previous={application.data ?? null} />;
}

function ApplyForm({ previous }: { previous: Application | null }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const canChangeKind = previous?.status === 'rejected';
  const resolvedKind = useMemo(() => resolvePartnerKind(user, previous), [user, previous]);
  const [kind, setKind] = useState<OrgKind>(resolvedKind);
  const [step, setStep] = useState(1);

  useEffect(() => {
    if (!canChangeKind) setKind(resolvePartnerKind(user, previous));
  }, [user, previous, canChangeKind]);
  const [form, setForm] = useState({
    organizationName: previous?.organizationName ?? '',
    legalName: previous?.legalName ?? '',
    registrationNumber: previous?.registrationNumber ?? '',
    medicalSchemeId: previous?.medicalSchemeId ?? '',
    industry: previous?.industry ?? '',
    coveredLives: previous?.coveredLives != null ? String(previous.coveredLives) : '',
    country: previous?.country ?? 'ZA',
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

  const isInsurer = kind === 'insurer';
  const stepTitle =
    step === 1 ? 'Organisation profile' : step === 2 ? 'Location & contact' : 'Programmes & submit';
  const stepSubtitle =
    step === 1
      ? 'Legal entity, registration, and scale, matched to how you signed up.'
      : step === 2
        ? 'Where you operate and who we should reach about this application.'
        : 'Choose programme areas, add context, and send your application to our partnerships team.';

  function buildPayload(): ApplicationInput {
    const lives = form.coveredLives.trim() === '' ? null : Number(form.coveredLives);
    return {
      kind,
      organizationName: form.organizationName.trim(),
      legalName: form.legalName.trim(),
      registrationNumber: form.registrationNumber.trim(),
      medicalSchemeId: kind === 'insurer' ? form.medicalSchemeId : undefined,
      industry: kind === 'employer' ? form.industry.trim() : undefined,
      coveredLives: lives !== null && Number.isFinite(lives) ? lives : null,
      country: form.country,
      province: form.province,
      city: form.city.trim(),
      contactName: form.contactName.trim(),
      contactEmail: form.contactEmail.trim(),
      contactPhone: form.contactPhone.trim(),
      website: form.website.trim(),
      interests,
      notes: form.notes.trim(),
    };
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    submit.mutate(buildPayload());
  }

  function goNext() {
    if (step === 1 && !form.organizationName.trim()) return;
    setStep((current) => Math.min(3, current + 1));
  }

  function goBack() {
    setStep((current) => Math.max(1, current - 1));
  }

  return (
    <PartnerOnboardingShell
      currentStep={step}
      title={stepTitle}
      subtitle={stepSubtitle}
      onBack={step > 1 ? goBack : undefined}
      backLabel="Previous step"
    >
      <form onSubmit={onSubmit}>
        {step === 1 ? (
          <OnboardingPanel>
            <PartnerTypeBanner kind={kind} canChangeKind={canChangeKind} onChangeKind={setKind} />
            <section className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field id="country" label="Country" help="Where the organisation is registered.">
                <select
                  id="country"
                  className="input"
                  value={form.country}
                  onChange={(event) => setForm((current) => ({ ...current, country: event.target.value, province: '' }))}
                >
                  {COUNTRIES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </Field>
              <Field id="organizationName" label="Organisation name" required>
                <input
                  id="organizationName"
                  className="input"
                  required
                  value={form.organizationName}
                  onChange={set('organizationName')}
                />
              </Field>
              <Field id="legalName" label="Registered legal name">
                <input id="legalName" className="input" value={form.legalName} onChange={set('legalName')} />
              </Field>
              <Field
                id="registrationNumber"
                label={registrationLabel(kind, form.country)}
                help={
                  form.country === 'KE'
                    ? isInsurer
                      ? 'Your Insurance Regulatory Authority licence.'
                      : 'From the Business Registration Service, for example PVT-ABC1234.'
                    : isInsurer
                      ? 'Medical schemes: your Council for Medical Schemes number.'
                      : 'For example 2015/123456/07.'
                }
              >
                <input
                  id="registrationNumber"
                  className="input"
                  value={form.registrationNumber}
                  onChange={set('registrationNumber')}
                />
              </Field>
              {isInsurer ? (
                <Field
                  id="medicalSchemeId"
                  label="Medical scheme"
                  help={
                    schemes.isError
                      ? 'We could not load the scheme list. You can still apply.'
                      : 'The scheme your members belong to, if you are one.'
                  }
                >
                  <select id="medicalSchemeId" className="input" value={form.medicalSchemeId} onChange={set('medicalSchemeId')}>
                    <option value="">{schemes.isPending ? 'Loading schemes…' : 'Not a medical scheme / not listed'}</option>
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
              <Field
                id="coveredLives"
                label={isInsurer ? 'Members covered' : 'Employees covered'}
                help="An estimate is fine."
              >
                <input
                  id="coveredLives"
                  type="number"
                  min={0}
                  inputMode="numeric"
                  className="input"
                  value={form.coveredLives}
                  onChange={set('coveredLives')}
                />
              </Field>
              <Field id="website" label="Website">
                <input id="website" type="url" className="input" placeholder="https://" value={form.website} onChange={set('website')} />
              </Field>
            </section>
            <div className="mt-8 flex justify-end">
              <button type="button" className="btn-primary" onClick={goNext} disabled={!form.organizationName.trim()}>
                Continue
              </button>
            </div>
          </OnboardingPanel>
        ) : null}

        {step === 2 ? (
          <OnboardingPanel>
            <PartnerTypeBanner kind={kind} canChangeKind={false} />
            <section className="mt-6 grid gap-4 sm:grid-cols-2">
              <Field id="province" label={regionsFor(form.country).label}>
                <select id="province" className="input" value={form.province} onChange={set('province')}>
                  <option value="">Choose a {regionsFor(form.country).label.toLowerCase()}</option>
                  {regionsFor(form.country).options.map((item) => (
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
            <section className="mt-8 grid gap-4 sm:grid-cols-2">
              <h2 className="text-base font-semibold text-[#344256] sm:col-span-2">Contact person</h2>
              <Field id="contactName" label="Name">
                <input id="contactName" className="input" autoComplete="name" value={form.contactName} onChange={set('contactName')} />
              </Field>
              <Field id="contactEmail" label="Email">
                <input
                  id="contactEmail"
                  type="email"
                  className="input"
                  autoComplete="email"
                  value={form.contactEmail}
                  onChange={set('contactEmail')}
                />
              </Field>
              <Field id="contactPhone" label="Phone">
                <input id="contactPhone" type="tel" className="input" autoComplete="tel" value={form.contactPhone} onChange={set('contactPhone')} />
              </Field>
            </section>
            <div className="mt-8 flex justify-end gap-3">
              <button type="button" className="btn-secondary" onClick={goBack}>
                Back
              </button>
              <button type="button" className="btn-primary" onClick={goNext}>
                Continue
              </button>
            </div>
          </OnboardingPanel>
        ) : null}

        {step === 3 ? (
          <OnboardingPanel>
            <PartnerTypeBanner kind={kind} canChangeKind={false} />
            <fieldset className="mt-6">
              <legend className="text-base font-semibold text-[#344256]">Programme areas you are interested in</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {CONDITIONS.map((item) => (
                  <label key={item.key} className="flex items-center gap-2 text-sm text-[#344256]">
                    <input
                      type="checkbox"
                      className="accent-anixi-green"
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
            <ReviewSummary kind={kind} form={form} interests={interests} schemes={schemes.data ?? []} />
            <FormError error={submit.error} />
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs text-[#65758b]">
                Before approval we ask you to sign a data processing agreement. Partners never receive data for underwriting.
              </p>
              <div className="flex shrink-0 gap-3">
                <button type="button" className="btn-secondary" onClick={goBack}>
                  Back
                </button>
                <button type="submit" className="btn-primary" disabled={submit.isPending || !form.organizationName.trim()}>
                  {submit.isPending ? 'Sending…' : 'Send application'}
                </button>
              </div>
            </div>
          </OnboardingPanel>
        ) : null}
      </form>
    </PartnerOnboardingShell>
  );
}

function PartnerTypeBanner({
  kind,
  canChangeKind,
  onChangeKind,
}: {
  kind: OrgKind;
  canChangeKind: boolean;
  onChangeKind?: (kind: OrgKind) => void;
}) {
  if (canChangeKind && onChangeKind) {
    return (
      <fieldset>
        <legend className="label">Organisation type</legend>
        <p className="help mb-3">Your previous application was rejected. You may choose a different partner type.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(['insurer', 'employer'] as OrgKind[]).map((option) => (
            <label
              key={option}
              className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm focus-within:ring-2 focus-within:ring-anixi-green ${
                kind === option ? 'border-anixi-green bg-anixi-mint' : 'border-[#e1e7ef]'
              }`}
            >
              <input
                type="radio"
                name="kind"
                className="accent-anixi-green"
                checked={kind === option}
                onChange={() => onChangeKind(option)}
              />
              <span className="font-medium">
                {option === 'insurer' ? 'Insurance (scheme or insurer)' : 'Corporate (employer)'}
              </span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }

  return (
    <div className="rounded-xl border border-anixi-green/25 bg-anixi-mint/40 px-4 py-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-anixi-green">Applying as</p>
      <p className="mt-1 text-base font-semibold text-[#344256]">{partnerKindLabel(kind)}</p>
      <p className="mt-1 text-sm text-[#65758b]">
        This matches the partner type you chose when you created your account.{' '}
        <Link to="/signup" className="font-medium text-anixi-green hover:underline">
          Wrong type?
        </Link>{' '}
        Sign out and register again with the correct option.
      </p>
    </div>
  );
}

function ReviewSummary({
  kind,
  form,
  interests,
  schemes,
}: {
  kind: OrgKind;
  form: Record<string, string>;
  interests: string[];
  schemes: { id: string; name: string }[];
}) {
  const schemeName = schemes.find((s) => s.id === form.medicalSchemeId)?.name;
  const interestLabels = CONDITIONS.filter((c) => interests.includes(c.key)).map((c) => c.label);
  return (
    <div className="mt-8 rounded-xl border border-[#e1e7ef] bg-[#f8fafc] p-4 text-sm text-[#344256]">
      <p className="font-semibold text-[#344256]">Review</p>
      <dl className="mt-3 grid gap-2 sm:grid-cols-2">
        <ReviewRow label="Organisation" value={form.organizationName || 'Not provided'} />
        <ReviewRow label="Partner type" value={partnerKindLabel(kind)} />
        {kind === 'insurer' && form.medicalSchemeId ? (
          <ReviewRow label="Medical scheme" value={schemeName ?? form.medicalSchemeId} />
        ) : null}
        {kind === 'employer' && form.industry ? <ReviewRow label="Industry" value={form.industry} /> : null}
        <ReviewRow label="Country" value={countryName(form.country)} />
        <ReviewRow label={regionsFor(form.country).label} value={form.province || 'Not provided'} />
        <ReviewRow label="Contact" value={form.contactEmail || 'Not provided'} />
        {interestLabels.length ? (
          <div className="sm:col-span-2">
            <dt className="text-xs font-medium text-[#65758b]">Programmes</dt>
            <dd className="mt-0.5">{interestLabels.join(', ')}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}

function ReviewRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-[#65758b]">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}

function Field({
  id,
  label,
  help,
  required,
  children,
}: {
  id: string;
  label: string;
  help?: string;
  required?: boolean;
  children: React.ReactNode;
}) {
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
