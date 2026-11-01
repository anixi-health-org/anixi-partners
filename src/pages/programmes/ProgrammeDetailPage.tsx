import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { Banner, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { ProgrammeStatusChip } from '../../components/Chip';
import { fetchProgramme, submitProgramme } from '../../services/programmes';
import { can } from '../../lib/permissions';
import { ENROLMENT_MODE_LABELS, PROGRAMME_KIND_LABELS, conditionLabel } from '../../lib/labels';
import { benefitLines } from '../../lib/programmeForm';
import { formatDate } from '../../lib/format';
import type { Organization, Programme } from '../../services/types';
import { ScreeningDays } from '../screenings/ScreeningDays';
import { NoUnderwritingNotice } from '../../components/Notices';

export function ProgrammeDetailPage() {
  const org = useOrg();
  const { programmeId = '' } = useParams();
  const queryClient = useQueryClient();
  const programme = useQuery({
    queryKey: ['programme', org.id, programmeId],
    queryFn: () => fetchProgramme(org.id, programmeId),
  });
  const submit = useMutation({
    mutationFn: () => submitProgramme(org.id, programmeId),
    onSuccess: async (updated) => {
      queryClient.setQueryData(['programme', org.id, programmeId], updated);
      await queryClient.invalidateQueries({ queryKey: ['programmes', org.id] });
      await queryClient.invalidateQueries({ queryKey: ['overview', org.id] });
    },
  });

  if (programme.isPending) return <LoadingBlock />;
  if (programme.isError) return <ErrorState error={programme.error} onRetry={() => programme.refetch()} />;
  const p = programme.data;
  const canManage = can(org, 'manageProgrammes');
  const benefits = benefitLines(p.benefits);

  return (
    <div>
      <div className="no-print">
        <Link to={`/o/${org.id}/programmes`} className="text-sm text-anixi-teal underline-offset-2 hover:underline">
          Back to programmes
        </Link>
      </div>
      <div className="no-print mt-3">
        <PageHeader
          title={p.name}
          description={<ProgrammeStatusChip status={p.status} />}
          actions={
            canManage ? (
              <>
                {p.status !== 'closed' ? (
                  <Link to={`/o/${org.id}/programmes/${p.id}/edit`} className="btn-secondary">
                    {p.status === 'active' ? 'Edit description or end date' : 'Edit'}
                  </Link>
                ) : null}
                {p.status === 'draft' ? (
                  <button type="button" className="btn-primary" disabled={submit.isPending} onClick={() => submit.mutate()}>
                    {submit.isPending ? 'Submitting' : 'Submit for activation'}
                  </button>
                ) : null}
              </>
            ) : null
          }
        />
      </div>

      <div className="no-print space-y-4">
        <FormError error={submit.error} />
        <StatusExplainer programme={p} canManage={canManage} />
      </div>

      {p.status === 'active' && p.joinCode ? <JoinCard org={org} programme={p} /> : null}

      <div className="no-print mt-6 grid gap-6 lg:grid-cols-2">
        <section className="card" aria-labelledby="about-heading">
          <h2 id="about-heading" className="text-base font-semibold text-anixi-green">
            About
          </h2>
          <dl className="mt-3 space-y-3 text-sm">
            <Item label="Type" value={PROGRAMME_KIND_LABELS[p.kind]} />
            <Item label="Description" value={p.description ?? 'No description yet.'} />
            <Item label="Conditions" value={p.conditions.length ? p.conditions.map(conditionLabel).join(', ') : 'Not set'} />
            <Item label="How Warriors join" value={ENROLMENT_MODE_LABELS[p.enrolmentMode]} />
            {org.kind === 'insurer' ? (
              <Item label="Care management" value={p.offersCareManagement ? 'Offered (Warriors choose)' : 'Not offered'} />
            ) : null}
            <Item label="Dates" value={`${formatDate(p.startsOn, 'No start date')} to ${formatDate(p.endsOn, 'no end date')}`} />
            {p.activatedAt ? <Item label="Activated" value={formatDate(p.activatedAt)} /> : null}
          </dl>
        </section>
        <section className="card" aria-labelledby="covered-heading">
          <h2 id="covered-heading" className="text-base font-semibold text-anixi-green">
            What is covered
          </h2>
          {benefits.length ? (
            <ul className="mt-3 list-disc space-y-1 pl-5 text-sm">
              {benefits.map((line) => (
                <li key={line}>{line}</li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-anixi-muted">
              Nothing yet. Say what the programme covers before you submit it.
            </p>
          )}
        </section>
      </div>

      {can(org, 'viewOutcomes') ? (
        <section className="no-print mt-6" aria-labelledby="screenings-heading">
          <h2 id="screenings-heading" className="text-base font-semibold text-anixi-green">
            Screening days
          </h2>
          <p className="mb-3 mt-1 text-sm text-anixi-muted">
            Health screening with a clinic for Warriors in this programme. You see totals only, never who took part.
          </p>
          <div className="space-y-4">
            <NoUnderwritingNotice />
            <ScreeningDays programmes={[p]} programmeId={p.id} fixedProgrammeId={p.id} />
          </div>
        </section>
      ) : null}
    </div>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-anixi-muted">{label}</dt>
      <dd className="whitespace-pre-line text-anixi-ink">{value}</dd>
    </div>
  );
}

function StatusExplainer({ programme, canManage }: { programme: Programme; canManage: boolean }) {
  switch (programme.status) {
    case 'draft':
      return (
        <Banner tone="info" title="Draft">
          {canManage
            ? 'Only your team can see this. When it is ready, submit it and Anixi will check that your contract covers it.'
            : 'Only your team can see this. An owner or admin can submit it for activation.'}
        </Banner>
      );
    case 'pending_activation':
      return (
        <Banner tone="warning" title="Waiting for Anixi">
          Anixi is checking that your contract covers this programme. Once it is active you get a join code and
          Warriors on your eligibility list see it in the app.
        </Banner>
      );
    case 'active':
      return (
        <Banner tone="success" title="Active">
          Warriors can join now. Terms are locked because Warriors agreed to them: only the description and end date can
          change.
          {programme.enrolmentMode === 'eligibility'
            ? ' This programme is for people on your eligibility list only, so it has no join code.'
            : ''}
        </Banner>
      );
    case 'closed':
      return (
        <Banner tone="info" title="Closed">
          This programme has ended. Its outcomes stay available in Outcomes and Reports.
        </Banner>
      );
    default:
      return null;
  }
}

function JoinCard({ org, programme }: { org: Organization; programme: Programme }) {
  const [copied, setCopied] = useState<string | null>(null);
  const code = programme.joinCode ?? '';
  const link = programme.joinLink ?? '';

  async function copy(text: string, what: string) {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      window.setTimeout(() => setCopied(null), 2000);
    } catch {
      setCopied('failed');
    }
  }

  return (
    <section aria-labelledby="join-heading" className="mt-6 rounded-2xl border-2 border-anixi-teal/30 bg-white p-6 shadow-card print:border-anixi-teal print:shadow-none">
      <div className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-anixi-teal">How to join</p>
          <h2 id="join-heading" className="mt-1 text-xl font-semibold text-anixi-green">
            {programme.name}
          </h2>
          <p className="text-sm text-anixi-muted">Sponsored by {org.name}</p>
          <ol className="mt-4 list-decimal space-y-1 pl-5 text-sm text-anixi-ink">
            <li>Download the Anixi Health app from the App Store or Google Play.</li>
            <li>Open Benefits and choose to join with a code.</li>
            <li>
              Enter the code <strong className="font-mono tracking-wider">{code}</strong>.
            </li>
            <li>Read what is shared, then join. You can leave at any time.</li>
          </ol>
          <p className="mt-3 text-xs text-anixi-muted">
            {org.kind === 'employer'
              ? `${org.name} only sees group totals. Your employer never sees whether you joined or anything about your health.`
              : programme.offersCareManagement
                ? `${org.name} sees group totals. Its care team sees your name and warning signs only if you choose care management.`
                : `${org.name} only sees group totals.`}
          </p>
        </div>
        <div className="flex flex-col items-center gap-2">
          <div className="rounded-xl border border-anixi-line bg-white p-3">
            <QRCodeSVG value={link} size={132} fgColor="#425950" aria-label={`QR code for ${link}`} role="img" />
          </div>
          <p className="font-mono text-2xl font-semibold tracking-[0.2em] text-anixi-green">{code}</p>
        </div>
      </div>
      <div className="no-print mt-5 flex flex-wrap gap-2 border-t border-anixi-line pt-4">
        <button type="button" className="btn-primary" onClick={() => void copy(code, 'code')}>
          Copy join code
        </button>
        <button type="button" className="btn-secondary" onClick={() => void copy(link, 'link')}>
          Copy app link
        </button>
        <button type="button" className="btn-secondary" onClick={() => window.print()}>
          Print card
        </button>
        <span aria-live="polite" className="self-center text-sm text-anixi-teal">
          {copied === 'code' ? 'Join code copied' : copied === 'link' ? 'Link copied' : copied === 'failed' ? 'Copy failed. Select the text instead.' : ''}
        </span>
      </div>
      <p className="no-print mt-2 break-all text-xs text-anixi-muted">App link: {link}</p>
    </section>
  );
}
