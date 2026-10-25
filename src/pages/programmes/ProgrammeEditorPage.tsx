import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useOrg } from '../../components/OrgContext';
import { PageHeader } from '../../components/PageHeader';
import { EmptyState, ErrorState, LoadingBlock } from '../../components/Feedback';
import { createProgramme, fetchProgramme, updateProgramme } from '../../services/programmes';
import { can } from '../../lib/permissions';
import { formToPayload, type ProgrammeFormState } from '../../lib/programmeForm';
import { ProgrammeForm } from './ProgrammeForm';

/** /programmes/new and /programmes/:programmeId/edit */
export function ProgrammeEditorPage() {
  const org = useOrg();
  const { programmeId } = useParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const existing = useQuery({
    queryKey: ['programme', org.id, programmeId],
    queryFn: () => fetchProgramme(org.id, programmeId ?? ''),
    enabled: Boolean(programmeId),
  });
  const save = useMutation({
    mutationFn: (form: ProgrammeFormState) => {
      const payload = formToPayload(form, org.kind, existing.data?.status ?? null);
      return programmeId ? updateProgramme(org.id, programmeId, payload) : createProgramme(org.id, payload);
    },
    onSuccess: async (programme) => {
      queryClient.setQueryData(['programme', org.id, programme.id], programme);
      await queryClient.invalidateQueries({ queryKey: ['programmes', org.id] });
      await queryClient.invalidateQueries({ queryKey: ['overview', org.id] });
      navigate(`/o/${org.id}/programmes/${programme.id}`);
    },
  });

  if (!can(org, 'manageProgrammes')) {
    return (
      <EmptyState title="Your role cannot change programmes" action={<Link to={`/o/${org.id}/programmes`} className="btn-secondary">Back to programmes</Link>}>
        Ask an owner or admin of your organisation.
      </EmptyState>
    );
  }
  if (programmeId && existing.isPending) return <LoadingBlock />;
  if (programmeId && existing.isError) return <ErrorState error={existing.error} onRetry={() => existing.refetch()} />;
  if (existing.data?.status === 'closed') return <Navigate to={`/o/${org.id}/programmes/${existing.data.id}`} replace />;

  return (
    <div>
      <PageHeader
        title={existing.data ? `Edit ${existing.data.name}` : 'New programme'}
        description={
          existing.data
            ? undefined
            : 'Save it as a draft first. When it is ready, submit it and Anixi will activate it once your contract covers it.'
        }
      />
      <ProgrammeForm
        org={org}
        programme={existing.data ?? null}
        busy={save.isPending}
        error={save.error}
        submitLabel={existing.data ? 'Save changes' : 'Save draft'}
        onSubmit={(form) => save.mutate(form)}
        onCancel={() => navigate(existing.data ? `/o/${org.id}/programmes/${existing.data.id}` : `/o/${org.id}/programmes`)}
      />
    </div>
  );
}
