import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '../../shared/api/http';
import type { Servico } from '../../shared/api/types';

export interface DadosServico {
  nome: string;
  duracaoMinutos: number;
  precoCentavos: number;
}

export function useServicos() {
  return useQuery({ queryKey: ['servicos'], queryFn: () => http<Servico[]>('/servicos') });
}

export function useCadastrarServico() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosServico) => http<Servico>('/servicos', { method: 'POST', body: dados }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['servicos'] }),
  });
}

export function useAtualizarServico() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...dados }: { id: number } & Partial<DadosServico & { ativo: boolean }>) =>
      http<Servico>(`/servicos/${id}`, { method: 'PATCH', body: dados }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['servicos'] }),
  });
}
