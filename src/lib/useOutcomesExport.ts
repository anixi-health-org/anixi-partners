import { useMutation } from '@tanstack/react-query';
import { downloadOutcomesCsv, type OutcomesParams } from '../services/outcomes';
import { saveBlob } from './download';

export function useOutcomesExport(orgId: string) {
  return useMutation({
    mutationFn: async (params: OutcomesParams) => {
      const { blob, fileName } = await downloadOutcomesCsv(orgId, params);
      saveBlob(blob, fileName ?? `anixi-outcomes-${params.days}d.csv`);
      return fileName;
    },
  });
}
