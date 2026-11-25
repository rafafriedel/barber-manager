import { useQuery } from '@tanstack/react-query';
import { http } from '../../shared/api/http';
import type { RelatorioGerencial } from '../../shared/api/types';

export function useRelatorioGerencial(de: string, ate: string) {
  return useQuery({
    queryKey: ['relatorios', 'gerencial', de, ate],
    enabled: de !== '' && ate !== '' && de <= ate,
    queryFn: () => http<RelatorioGerencial>('/relatorios/gerencial', { query: { de, ate } }),
  });
}
