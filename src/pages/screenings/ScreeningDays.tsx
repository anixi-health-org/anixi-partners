import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { Banner, EmptyState, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { Chip, type ChipTone } from '../../components/Chip';
import { ConfirmButton } from '../../components/ConfirmButton';
import { MetricValue } from '../../components/Metric';
import {
  cancelScreening,
  createScreening,
  fetchScreenings,
  publishScreening,
  updateScreening,
} from '../../services/screenings';
import type { Programme, ScreeningEvent, ScreeningStatus } from '../../services/types';
import { can } from '../../lib/permissions';
import { FEATURE_MIN_TIER, featureAllowed, upgradeHint } from '../../lib/plan';
import { formatDateTime } from '../../lib/format';
import {
  SCREENING_STATUS_LABELS,
  canEditScreening,
  publishBlocker,
  screeningFormToPayload,
  type ScreeningFormState,
} from '../../lib/screenings';
import { ScreeningForm } from './ScreeningForm';

const STATUS_TONE: Record<ScreeningStatus, ChipTone> = { draft: 'neutral', published: 'teal', cancelled: 'grey' };

type Editing = { mode: 'new' } | { mode: 'edit'; event: ScreeningEvent } | null;

/**
 * Screening days for one programme (fixedProgrammeId) or for every programme.
 * Partners only ever see totals for a day, each hidden under the minimum group size.
 */
export function ScreeningDays({
  programmes,
  programmeId,
  fixedProgrammeId = null,
}: {
  programmes: Programme[];
  /** Filters the list; empty means every programme. */
  programmeId: string;
  fixedProgrammeId?: string | null;
}) {
  const org = useOrg();
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<Editing>(null);
  const canManage = can(org, 'manageProgrammes');
  const included = featureAllowed(org, 'screeningDays');
  const openProgrammes = programmes.filter((p) => p.status !== 'closed');

  const events = useQuery({
    queryKey: ['screenings', org.id, programmeId || 'all'],
    queryFn: () => fetchScreenings(org.id, programmeId || undefined),
  });

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['screenings', org.id] });

  const save = useMutation({
    mutationFn: ({ form, programme }: { form: ScreeningFormState; programme: string }) => {
      if (editing?.mode === 'edit') {
        return updateScreening(
          org.id,
          editing.event.id,
          screeningFormToPayload(form, { status: editing.event.status }),
        );
      }
      return createScreening(org.id, screeningFormToPayload(form, { programmeId: programme, status: null }));
    },
    onSuccess: async () => {
      setEditing(null);
      await refresh();
    },
  });

  const programmeName = (id: string) => programmes.find((p) => p.id === id)?.name ?? null;
  const programmeStatus = (id: string) => programmes.find((p) => p.id === id)?.status;

  const newButton =
    canManage && included && !editing && openProgrammes.length ? (
      <button
        type="button"
        className="btn-primary"
        onClick={() => {
          save.reset();
          setEditing({ mode: 'new' });
        }}
      >
        New screening day
      </button>
    ) : null;

  return (
    <div className="space-y-4">
      {canManage && !included ? (
        <Banner tone="info" title="Screening days are not in your plan">
          {upgradeHint(FEATURE_MIN_TIER.screeningDays)}
        </Banner>
      ) : null}
      {newButton ? <div className="flex flex-wrap gap-2">{newButton}</div> : null}

      {editing ? (
        <section className="card" aria-labelledby="screening-form-heading">
          <h3 id="screening-form-heading" className="mb-3 text-base font-semibold text-anixi-green">
            {editing.mode === 'edit' ? `Edit ${editing.event.name}` : 'New screening day'}
          </h3>
          <ScreeningForm
            key={editing.mode === 'edit' ? editing.event.id : 'new'}
            event={editing.mode === 'edit' ? editing.event : null}
            programmes={openProgrammes}
            fixedProgrammeId={fixedProgrammeId}
            busy={save.isPending}
            error={save.error}
            onSubmit={(form, programme) => save.mutate({ form, programme })}
            onCancel={() => setEditing(null)}
          />
        </section>
      ) : null}

      {events.isPending ? <LoadingBlock /> : null}
      {events.isError ? <ErrorState error={events.error} onRetry={() => events.refetch()} /> : null}
      {events.data && events.data.length === 0 && !editing ? (
        <EmptyState title="No screening days yet">
          {!canManage
            ? 'An owner or admin can plan a screening day for a programme.'
            : !included
              ? 'Screening days come with a plan upgrade.'
              : openProgrammes.length
                ? 'Plan a day at your workplace: choose the tests and the clinic that records results, then publish to invite Warriors.'
                : 'Create a programme first. Warriors in it are invited when you publish a screening day.'}
        </EmptyState>
      ) : null}
      {events.data && events.data.length > 0 ? (
        <ul className="space-y-3">
          {events.data.map((event) => (
            <li key={event.id}>
              <ScreeningCard
                event={event}
                programmeName={fixedProgrammeId ? null : programmeName(event.programmeId)}
                programmeStatus={programmeStatus(event.programmeId)}
                canManage={canManage}
                included={included}
                minCohortSize={org.minCohortSize}
                orgId={org.id}
                onEdit={() => {
                  save.reset();
                  setEditing({ mode: 'edit', event });
                }}
                onChanged={refresh}
              />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function ScreeningCard({
  event,
  programmeName,
  programmeStatus,
  canManage,
  included,
  minCohortSize,
  orgId,
  onEdit,
  onChanged,
}: {
  event: ScreeningEvent;
  programmeName: string | null;
  programmeStatus: Programme['status'] | undefined;
  canManage: boolean;
  included: boolean;
  minCohortSize: number;
  orgId: string;
  onEdit: () => void;
  onChanged: () => Promise<unknown>;
}) {
  const [confirmPublish, setConfirmPublish] = useState(false);
  const publish = useMutation({
    mutationFn: () => publishScreening(orgId, event.id),
    onSuccess: async () => {
      setConfirmPublish(false);
      await onChanged();
    },
  });
  const cancel = useMutation({ mutationFn: () => cancelScreening(orgId, event.id), onSuccess: onChanged });
  const blocker = publishBlocker(event, { programmeStatus });
  const headingId = `screening-${event.id}`;
  const busy = publish.isPending || cancel.isPending;

  return (
    <article aria-labelledby={headingId} className="rounded-2xl border border-anixi-line bg-white p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 id={headingId} className="break-words font-semibold text-anixi-green">
            {event.name}
          </h3>
          {programmeName ? <p className="text-xs text-anixi-muted">{programmeName}</p> : null}
        </div>
        <Chip tone={STATUS_TONE[event.status] ?? 'neutral'}>{SCREENING_STATUS_LABELS[event.status] ?? event.status}</Chip>
      </div>

      <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <Item label="When">
          {formatDateTime(event.startsAt)}
          {event.endsAt ? ` to ${formatDateTime(event.endsAt)}` : ''}
        </Item>
        <Item label="Where">{event.location}</Item>
        <Item label="Tests">{event.testLabels.length ? event.testLabels.join(', ') : 'None chosen'}</Item>
        <Item label="Clinic">{event.practiceName ?? 'Not chosen yet'}</Item>
        <Item label="Places">{typeof event.capacity === 'number' ? String(event.capacity) : 'No limit'}</Item>
      </dl>

      <div className="mt-4 border-t border-anixi-line pt-3">
        <h4 className="text-sm font-medium text-anixi-ink">Totals</h4>
        {event.status === 'draft' ? (
          <p className="mt-1 text-sm text-anixi-muted">Totals appear once invitations go out.</p>
        ) : (
          <dl className="mt-2 grid grid-cols-1 gap-3 text-sm min-[420px]:grid-cols-2 lg:grid-cols-5">
            <Total label="Invited" cell={event.totals.invited} format="count" k={minCohortSize} />
            <Total label="Accepted" cell={event.totals.accepted} format="count" k={minCohortSize} />
            <Total label="Attended" cell={event.totals.attended} format="count" k={minCohortSize} />
            <Total label="Attended of invited" cell={event.totals.attendedRate} format="rate" k={minCohortSize} />
            <Total label="Needed follow-up" cell={event.totals.followUpNeededRate} format="rate" k={minCohortSize} />
          </dl>
        )}
      </div>

      {canManage && event.status !== 'cancelled' ? (
        <div className="mt-4 space-y-3 border-t border-anixi-line pt-3">
          <FormError error={publish.error ?? cancel.error} />
          {confirmPublish ? (
            <div role="alertdialog" aria-labelledby={`${headingId}-confirm`} className="rounded-xl border border-anixi-teal/30 bg-anixi-mint p-3 text-sm text-anixi-green">
              <p id={`${headingId}-confirm`} className="font-semibold">
                Send invitations?
              </p>
              <p className="mt-1">
                Every Warrior in {programmeName ?? 'this programme'} is invited in the Anixi app, and Warriors who join the
                programme later are invited too. Invitations cannot be taken back. Once sent, the tests and clinic are
                locked. You will only ever see totals, never who accepted or attended.
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button type="button" className="btn-primary" autoFocus disabled={busy} onClick={() => publish.mutate()}>
                  {publish.isPending ? 'Sending invitations' : 'Yes, send invitations'}
                </button>
                <button type="button" className="btn-ghost" disabled={busy} onClick={() => setConfirmPublish(false)}>
                  Not yet
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              {included && canEditScreening(event) ? (
                <button type="button" className="btn-secondary" disabled={busy} onClick={onEdit}>
                  Edit
                </button>
              ) : null}
              {included && event.status === 'draft' ? (
                <button
                  type="button"
                  className="btn-primary"
                  disabled={busy || blocker !== null}
                  aria-describedby={blocker ? `${headingId}-blocker` : undefined}
                  onClick={() => setConfirmPublish(true)}
                >
                  Publish
                </button>
              ) : null}
              <ConfirmButton
                onConfirm={() => cancel.mutate()}
                confirmLabel="Yes, cancel this day"
                disabled={busy}
                ariaLabel={`Cancel ${event.name}`}
              >
                {cancel.isPending ? 'Cancelling' : 'Cancel day'}
              </ConfirmButton>
            </div>
          )}
          {included && event.status === 'draft' && blocker && !confirmPublish ? (
            <p id={`${headingId}-blocker`} className="text-xs text-anixi-muted">
              To publish: {blocker}
            </p>
          ) : null}
        </div>
      ) : null}
    </article>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="min-w-0">
      <dt className="text-anixi-muted">{label}</dt>
      <dd className="break-words text-anixi-ink">{children}</dd>
    </div>
  );
}

function Total({
  label,
  cell,
  format,
  k,
}: {
  label: string;
  cell: ScreeningEvent['totals']['invited'] | undefined;
  format: 'count' | 'rate';
  k: number;
}) {
  return (
    <div className="min-w-0">
      <dt className="text-anixi-muted">{label}</dt>
      <dd className="font-semibold text-anixi-green">
        <MetricValue cell={cell} format={format} minCohortSize={k} />
      </dd>
    </div>
  );
}
