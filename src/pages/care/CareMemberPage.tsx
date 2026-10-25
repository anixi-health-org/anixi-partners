import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { Banner, EmptyState, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { CareConsentBanner } from '../../components/CareConsentBanner';
import { FlagChip } from '../../components/FlagChip';
import { fetchCareMember, logOutreach } from '../../services/careManagement';
import { ApiError } from '../../services/api';
import { CHANNEL_LABELS, OUTCOME_LABELS } from '../../lib/labels';
import { formatDate, formatDateTime } from '../../lib/format';
import type { CareMemberDetail, OutreachChannel, OutreachOutcome } from '../../services/types';

export function CareMemberPage() {
  const org = useOrg();
  const { enrolmentId = '' } = useParams();
  const member = useQuery({
    queryKey: ['careMember', org.id, enrolmentId],
    queryFn: () => fetchCareMember(org.id, enrolmentId),
    retry: (count, error) => !(error instanceof ApiError && error.status === 404) && count < 2,
  });
  const back = (
    <Link to={`/o/${org.id}/care`} className="text-sm text-anixi-teal underline-offset-2 hover:underline">
      Back to care management
    </Link>
  );

  if (member.isPending) return <LoadingBlock />;
  if (member.isError) {
    if (member.error instanceof ApiError && member.error.status === 404) {
      return (
        <div className="space-y-4">
          {back}
          <EmptyState title="This member is not sharing with your care team">
            They may have switched care management off or left the programme. Their details are no longer available to
            you.
          </EmptyState>
        </div>
      );
    }
    return <ErrorState error={member.error} onRetry={() => member.refetch()} />;
  }
  const m = member.data;
  return (
    <div className="space-y-6">
      {back}
      <div>
        <h1 className="text-2xl font-semibold text-anixi-green">{m.displayName}</h1>
        <p className="text-sm text-anixi-muted">
          {m.programme.name}
          {m.memberNumber ? ` · Member ${m.memberNumber}` : ''} · Sharing since {formatDate(m.careManagementSince, 'unknown')}
        </p>
      </div>
      <CareConsentBanner />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Signals member={m} />
          <OutreachLog member={m} />
        </div>
        <div className="space-y-6">
          <section className="card" aria-labelledby="contact-heading">
            <h2 id="contact-heading" className="text-base font-semibold text-anixi-green">
              Contact
            </h2>
            <dl className="mt-3 space-y-2 text-sm">
              <div>
                <dt className="text-anixi-muted">Phone</dt>
                <dd>{m.contact.phone ? <a className="text-anixi-teal underline" href={`tel:${m.contact.phone}`}>{m.contact.phone}</a> : 'Not given'}</dd>
              </div>
              <div>
                <dt className="text-anixi-muted">Email</dt>
                <dd className="break-all">
                  {m.contact.email ? <a className="text-anixi-teal underline" href={`mailto:${m.contact.email}`}>{m.contact.email}</a> : 'Not given'}
                </dd>
              </div>
            </dl>
          </section>
          <OutreachForm enrolmentId={m.enrolmentId} />
        </div>
      </div>
    </div>
  );
}

function Signals({ member }: { member: CareMemberDetail }) {
  const s = member.signals;
  return (
    <section className="card" aria-labelledby="signals-heading">
      <h2 id="signals-heading" className="text-base font-semibold text-anixi-green">
        Warning signs (last 30 days)
      </h2>
      <div className="mt-3 flex flex-wrap gap-1.5">
        {s.flags.length ? s.flags.map((flag) => <FlagChip key={flag} flag={flag} />) : <span className="text-sm text-anixi-muted">No warning signs right now.</span>}
      </div>
      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <Stat label="Doses taken" value={s.adherenceRate !== null ? `${s.adherenceRate}%` : 'No doses scheduled'} />
        <Stat label="Missed doses" value={String(s.missedDoses)} />
        <Stat
          label="Latest blood pressure"
          value={
            s.latestBloodPressure
              ? `${s.latestBloodPressure.systolic}/${s.latestBloodPressure.diastolic} mmHg (${s.latestBloodPressure.controlled ? 'on target' : 'above target'})`
              : 'No reading'
          }
          sub={s.latestBloodPressure ? formatDateTime(s.latestBloodPressure.recordedAt) : undefined}
        />
        <Stat
          label="Latest glucose"
          value={
            s.latestGlucose
              ? `${s.latestGlucose.mmolPerL} mmol/L (${s.latestGlucose.inRange ? 'in range' : 'out of range'})`
              : 'No reading'
          }
          sub={s.latestGlucose ? formatDateTime(s.latestGlucose.recordedAt) : undefined}
        />
        <Stat label="Open alerts with their care team" value={String(s.openEscalations)} />
        <Stat label="Last active in the app" value={formatDateTime(s.lastActivityAt, 'Never')} />
      </dl>
      <p className="mt-4 text-xs text-anixi-muted">
        You see signals only, never doctor notes, messages, documents or chats with Ayah.
      </p>
    </section>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div>
      <dt className="text-anixi-muted">{label}</dt>
      <dd className="font-medium text-anixi-ink">{value}</dd>
      {sub ? <dd className="text-xs text-anixi-muted">{sub}</dd> : null}
    </div>
  );
}

function OutreachLog({ member }: { member: CareMemberDetail }) {
  return (
    <section className="card" aria-labelledby="outreach-heading">
      <h2 id="outreach-heading" className="text-base font-semibold text-anixi-green">
        Outreach log
      </h2>
      {member.outreach.length === 0 ? (
        <p className="mt-2 text-sm text-anixi-muted">No outreach logged yet. Log each call or message so your team stays in step.</p>
      ) : (
        <ol className="mt-3 divide-y divide-anixi-line">
          {member.outreach.map((note) => (
            <li key={note.id} className="py-3 text-sm">
              <p className="font-medium">
                {CHANNEL_LABELS[note.channel] ?? note.channel}: {OUTCOME_LABELS[note.outcome] ?? note.outcome}
              </p>
              {note.note ? <p className="mt-1 whitespace-pre-line text-anixi-ink">{note.note}</p> : null}
              <p className="mt-1 text-xs text-anixi-muted">
                {formatDateTime(note.createdAt)}
                {note.authorName ? ` by ${note.authorName}` : ''}
              </p>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function OutreachForm({ enrolmentId }: { enrolmentId: string }) {
  const org = useOrg();
  const queryClient = useQueryClient();
  const [channel, setChannel] = useState<OutreachChannel>('phone');
  const [outcome, setOutcome] = useState<OutreachOutcome | ''>('');
  const [note, setNote] = useState('');
  const save = useMutation({
    mutationFn: () => logOutreach(org.id, enrolmentId, { channel, outcome: outcome as OutreachOutcome, note: note.trim() }),
    onSuccess: async () => {
      setOutcome('');
      setNote('');
      await queryClient.invalidateQueries({ queryKey: ['careMember', org.id, enrolmentId] });
      await queryClient.invalidateQueries({ queryKey: ['care', org.id] });
    },
  });

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (outcome) save.mutate();
  }

  return (
    <section className="card" aria-labelledby="log-heading">
      <h2 id="log-heading" className="text-base font-semibold text-anixi-green">
        Log outreach
      </h2>
      <form onSubmit={onSubmit} className="mt-3 space-y-3">
        <div>
          <label htmlFor="channel" className="label">
            How you reached out
          </label>
          <select id="channel" className="input" value={channel} onChange={(e) => setChannel(e.target.value as OutreachChannel)}>
            {Object.entries(CHANNEL_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="outcome" className="label">
            What happened
          </label>
          <select id="outcome" className="input" required value={outcome} onChange={(e) => setOutcome(e.target.value as OutreachOutcome)}>
            <option value="">Choose one</option>
            {Object.entries(OUTCOME_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="note" className="label">
            Note (optional)
          </label>
          <textarea
            id="note"
            rows={3}
            maxLength={2000}
            className="input"
            aria-describedby="note-help"
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
          <p id="note-help" className="help">
            Keep it practical, for example the next call date. Do not record diagnoses.
          </p>
        </div>
        <FormError error={save.error} />
        {save.isSuccess ? <Banner tone="success" role="status">Outreach logged.</Banner> : null}
        <button type="submit" className="btn-primary w-full" disabled={!outcome || save.isPending}>
          {save.isPending ? 'Saving' : 'Log outreach'}
        </button>
      </form>
    </section>
  );
}
