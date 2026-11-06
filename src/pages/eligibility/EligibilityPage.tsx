import { useEffect, useRef, useState, type DragEvent, type FormEvent } from 'react';
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { Banner, EmptyState, ErrorState, FormError, LoadingBlock } from '../../components/Feedback';
import { ConfirmButton } from '../../components/ConfirmButton';
import { fetchEligibility, fetchImports, removeEligibility, uploadEligibility } from '../../services/eligibility';
import { fetchProgrammes } from '../../services/programmes';
import { eligibilityTemplate, templateFileName, templateHeaders } from '../../lib/csvTemplate';
import { saveText } from '../../lib/download';
import { formatDateTime } from '../../lib/format';
import { formatNumber } from '../../lib/suppression';
import type { EligibilityImport, Programme } from '../../services/types';

const MAX_BYTES = 5 * 1024 * 1024;

export function EligibilityPage() {
  const org = useOrg();
  const isInsurer = org.kind === 'insurer';
  const programmes = useQuery({ queryKey: ['programmes', org.id], queryFn: () => fetchProgrammes(org.id) });
  const listable = (programmes.data ?? []).filter((p) => p.status !== 'closed');
  const names = new Map((programmes.data ?? []).map((p) => [p.id, p.name]));

  return (
    <div>
      <PageHeader
        title="Eligibility"
        description={`Upload the ${isInsurer ? 'members' : 'employees'} who may join your programmes. When someone on the list signs up to Anixi, the app shows them your programme.`}
        actions={
          <button type="button" className="btn-secondary" onClick={() => saveText(eligibilityTemplate(org.kind), templateFileName(org.kind))}>
            Download CSV template
          </button>
        }
      />
      <div className="space-y-6">
        <Banner tone="info" title="How we protect this list">
          ID numbers are never stored: we keep only a one-way hash, used to match people when they sign up. This list
          never shows who joined a programme
          {isInsurer ? '' : ', because that could reveal a health condition to an employer'}. Removed rows are deleted
          after 90 days.
        </Banner>
        <UploadCard programmes={listable} />
        <ImportHistory programmeNames={names} />
        <RecordList programmes={programmes.data ?? []} programmeNames={names} />
      </div>
    </div>
  );
}

function UploadCard({ programmes }: { programmes: Programme[] }) {
  const org = useOrg();
  const queryClient = useQueryClient();
  const input = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [programmeId, setProgrammeId] = useState('');
  const [dragging, setDragging] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const upload = useMutation({
    mutationFn: (selected: File) => uploadEligibility(org.id, selected, programmeId || undefined),
    onSuccess: async () => {
      setFile(null);
      if (input.current) input.current.value = '';
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['imports', org.id] }),
        queryClient.invalidateQueries({ queryKey: ['eligibility', org.id] }),
        queryClient.invalidateQueries({ queryKey: ['overview', org.id] }),
      ]);
    },
  });

  function choose(selected: File | undefined | null) {
    upload.reset();
    setFileError(null);
    if (!selected) return;
    if (!/\.csv$/i.test(selected.name) && selected.type !== 'text/csv') {
      setFileError('Choose a .csv file. In Excel use File, Save as, CSV UTF-8.');
      return;
    }
    if (selected.size > MAX_BYTES) {
      setFileError('The file is larger than 5 MB. Split it and upload the parts.');
      return;
    }
    setFile(selected);
  }

  function onDrop(event: DragEvent) {
    event.preventDefault();
    setDragging(false);
    choose(event.dataTransfer.files?.[0]);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    if (file) upload.mutate(file);
  }

  const result = upload.data;
  return (
    <section aria-labelledby="upload-heading" className="card">
      <h2 id="upload-heading" className="text-base font-semibold text-anixi-green">
        Upload a list
      </h2>
      <p className="mt-1 text-sm text-anixi-muted">
        Columns we read: {templateHeaders(org.kind).join(', ')}. Each row needs at least a{' '}
        {org.kind === 'insurer' ? 'member number' : 'employee number'}, email, phone or ID number. Uploading the same
        person again updates their row.
      </p>
      <form onSubmit={onSubmit} className="mt-4 space-y-4">
        <div
          onDragOver={(event) => {
            event.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition ${
            dragging ? 'border-anixi-teal bg-anixi-mint' : 'border-anixi-line bg-anixi-slate'
          }`}
        >
          <p className="text-sm text-anixi-ink">{file ? file.name : 'Drag a CSV file here'}</p>
          <p className="text-xs text-anixi-muted">{file ? `${formatNumber(Math.ceil(file.size / 1024))} KB` : 'or'}</p>
          <label htmlFor="eligibility-file" className="btn-secondary cursor-pointer focus-within:ring-2 focus-within:ring-anixi-teal">
            {file ? 'Choose a different file' : 'Choose a file'}
            <input
              ref={input}
              id="eligibility-file"
              type="file"
              accept=".csv,text/csv"
              className="sr-only"
              onChange={(event) => choose(event.target.files?.[0])}
            />
          </label>
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_auto] sm:items-end">
          <div>
            <label htmlFor="upload-programme" className="label">
              Programme
            </label>
            <select id="upload-programme" className="input" value={programmeId} onChange={(e) => setProgrammeId(e.target.value)}>
              <option value="">All programmes (organisation-wide list)</option>
              {programmes.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
          <button type="submit" className="btn-primary" disabled={!file || upload.isPending}>
            {upload.isPending ? 'Uploading' : 'Upload list'}
          </button>
        </div>
        <FormError error={fileError ?? upload.error} />
        {result ? (
          <Banner tone={result.errorCount ? 'warning' : 'success'} title="Upload finished" role="status">
            {formatNumber(result.rowCount)} {result.rowCount === 1 ? 'row' : 'rows'} read: {formatNumber(result.createdCount)} added,{' '}
            {formatNumber(result.updatedCount)} updated, {formatNumber(result.errorCount)} with problems.
            {result.errorCount ? ' See the problem rows in the upload history below.' : ''}
          </Banner>
        ) : null}
      </form>
    </section>
  );
}

function ImportHistory({ programmeNames }: { programmeNames: Map<string, string> }) {
  const org = useOrg();
  const imports = useQuery({ queryKey: ['imports', org.id], queryFn: () => fetchImports(org.id) });
  return (
    <section aria-labelledby="history-heading" className="card">
      <h2 id="history-heading" className="text-base font-semibold text-anixi-green">
        Upload history
      </h2>
      {imports.isPending ? <LoadingBlock /> : null}
      {imports.isError ? <ErrorState error={imports.error} onRetry={() => imports.refetch()} /> : null}
      {imports.data && imports.data.length === 0 ? (
        <p className="mt-2 text-sm text-anixi-muted">No uploads yet. Download the template, fill it in and upload it above.</p>
      ) : null}
      {imports.data && imports.data.length > 0 ? (
        <ul className="mt-3 divide-y divide-anixi-line">
          {imports.data.map((row) => (
            <ImportRow key={row.id} row={row} programmeName={row.programmeId ? programmeNames.get(row.programmeId) : undefined} />
          ))}
        </ul>
      ) : null}
    </section>
  );
}

function ImportRow({ row, programmeName }: { row: EligibilityImport; programmeName?: string }) {
  return (
    <li className="py-3 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="font-medium text-anixi-ink">{row.fileName ?? 'Upload'}</span>
        <span className="text-xs text-anixi-muted">
          {formatDateTime(row.createdAt)}
          {row.uploadedBy ? ` by ${row.uploadedBy}` : ''}
        </span>
      </div>
      <p className="mt-1 text-xs text-anixi-muted">
        {programmeName ?? (row.programmeId ? 'Programme' : 'All programmes')} · {formatNumber(row.rowCount)} {row.rowCount === 1 ? 'row' : 'rows'} ·{' '}
        {formatNumber(row.createdCount)} added · {formatNumber(row.updatedCount)} updated ·{' '}
        <span className={row.errorCount ? 'font-medium text-amber-800' : ''}>
          {formatNumber(row.errorCount)} {row.errorCount === 1 ? 'problem' : 'problems'}
        </span>
      </p>
      {row.errors.length ? (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-medium text-anixi-teal">Show problem rows</summary>
          <ul className="mt-2 space-y-1 rounded-lg bg-amber-50 p-3 text-xs text-amber-900">
            {row.errors.map((err, index) => (
              <li key={`${err.line}-${index}`}>
                Line {err.line}: {err.error}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </li>
  );
}

function RecordList({ programmes, programmeNames }: { programmes: Programme[]; programmeNames: Map<string, string> }) {
  const org = useOrg();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [programmeId, setProgrammeId] = useState('');
  const list = useQuery({
    queryKey: ['eligibility', org.id, q, page, programmeId],
    queryFn: () => fetchEligibility(org.id, { q, page, programmeId: programmeId || undefined }),
    placeholderData: keepPreviousData,
  });
  const remove = useMutation({
    mutationFn: (recordId: string) => removeEligibility(org.id, recordId),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['eligibility', org.id] }),
        queryClient.invalidateQueries({ queryKey: ['overview', org.id] }),
        queryClient.invalidateQueries({ queryKey: ['outcomes', org.id] }),
      ]);
    },
  });
  const totalPages = list.data ? Math.max(1, Math.ceil(list.data.total / Math.max(1, list.data.pageSize))) : 1;
  const total = list.data?.total ?? 0;

  // Removing the last person on the last page leaves this page past the end: step back.
  useEffect(() => {
    if (list.data && !list.isPlaceholderData && page > totalPages) setPage(totalPages);
  }, [list.data, list.isPlaceholderData, page, totalPages]);

  return (
    <section aria-labelledby="list-heading" className="card">
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <h2 id="list-heading" className="text-base font-semibold text-anixi-green">
            People on your lists
          </h2>
          {list.data ? (
            <p className="text-xs text-anixi-muted" aria-live="polite">
              {formatNumber(list.data.total)} {list.data.total === 1 ? 'person' : 'people'}
            </p>
          ) : null}
        </div>
        <form
          role="search"
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(event) => {
            event.preventDefault();
            setPage(1);
            setQ(search.trim());
          }}
        >
          <label htmlFor="list-programme" className="sr-only">
            Filter by programme
          </label>
          <select
            id="list-programme"
            className="input sm:w-48"
            value={programmeId}
            onChange={(e) => {
              setPage(1);
              setProgrammeId(e.target.value);
            }}
          >
            <option value="">All lists</option>
            {programmes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <label htmlFor="list-search" className="sr-only">
            Search by name, email or number
          </label>
          <input
            id="list-search"
            type="search"
            className="input sm:w-64"
            placeholder="Name, email or number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="submit" className="btn-secondary">
            Search
          </button>
        </form>
      </div>
      <FormError error={remove.error} />
      {list.isPending ? <LoadingBlock /> : null}
      {list.isError ? <ErrorState error={list.error} onRetry={() => list.refetch()} /> : null}
      {list.data && total === 0 ? (
        <div className="mt-4">
          <EmptyState title={q ? 'Nobody matches that search' : 'Your list is empty'}>
            {q ? 'Try a different name, email or number.' : 'Upload a CSV above to add people.'}
          </EmptyState>
        </div>
      ) : null}
      {list.data && list.data.rows.length > 0 ? (
        <>
          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full divide-y divide-anixi-line">
              <thead>
                <tr>
                  <th scope="col" className="table-head">Name</th>
                  <th scope="col" className="table-head">{org.kind === 'insurer' ? 'Member number' : 'Employee number'}</th>
                  <th scope="col" className="table-head">Contact</th>
                  <th scope="col" className="table-head">ID number</th>
                  <th scope="col" className="table-head">List</th>
                  <th scope="col" className="table-head"><span className="sr-only">Actions</span></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-anixi-line">
                {list.data.rows.map((row) => (
                  <tr key={row.id}>
                    <td className="table-cell">{row.displayName ?? <span className="text-anixi-muted">No name</span>}</td>
                    <td className="table-cell font-mono text-xs">
                      {row.externalRef ?? ''}
                      {row.dependantCode ? ` / ${row.dependantCode}` : ''}
                    </td>
                    <td className="table-cell text-xs">
                      {row.email ? <div>{row.email}</div> : null}
                      {row.phone ? <div>{row.phone}</div> : null}
                    </td>
                    <td className="table-cell text-xs">{row.hasIdNumber ? 'Stored as hash' : 'Not given'}</td>
                    <td className="table-cell text-xs">{row.programmeId ? programmeNames.get(row.programmeId) ?? 'Programme' : 'All programmes'}</td>
                    <td className="table-cell text-right">
                      <ConfirmButton
                        ariaLabel={`Remove ${row.displayName ?? row.email ?? row.externalRef ?? 'this person'}`}
                        disabled={remove.isPending}
                        onConfirm={() => remove.mutate(row.id)}
                      >
                        Remove
                      </ConfirmButton>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      ) : null}
      {list.data && total > 0 ? (
        <nav aria-label="Pages" className="mt-4 flex items-center justify-between text-sm">
          <button type="button" className="btn-secondary" disabled={page <= 1 || list.isFetching} onClick={() => setPage((n) => n - 1)}>
            Previous
          </button>
          <span className="text-anixi-muted">
            Page {Math.min(list.data.page, totalPages)} of {totalPages}
          </span>
          <button type="button" className="btn-secondary" disabled={page >= totalPages || list.isFetching} onClick={() => setPage((n) => n + 1)}>
            Next
          </button>
        </nav>
      ) : null}
    </section>
  );
}
