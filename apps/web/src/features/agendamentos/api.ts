import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '../../shared/api/http';
import type { Agendamento } from '../../shared/api/types';

export interface FiltroAgenda {
  data?: string;
  status?: string;
}

export const agendamentoKeys = {
  all: ['agendamentos'] as const,
  lista: (f: FiltroAgenda) => ['agendamentos', f] as const,
  horarios: (barbeiroId: number, servicoId: number, data: string) =>
    ['horarios', barbeiroId, servicoId, data] as const,
};

export function useAgendamentos(filtro: FiltroAgenda = {}) {
  return useQuery({
    queryKey: agendamentoKeys.lista(filtro),
    queryFn: () => http<Agendamento[]>('/agendamentos', { query: { ...filtro } }),
  });
}

export function useHorariosDisponiveis(barbeiroId: number | null, servicoId: number | null, data: string) {
  return useQuery({
    queryKey: agendamentoKeys.horarios(barbeiroId ?? 0, servicoId ?? 0, data),
    enabled: barbeiroId !== null && servicoId !== null && data !== '',
    queryFn: () =>
      http<{ horarios: string[] }>(`/barbeiros/${barbeiroId}/horarios-disponiveis`, {
        query: { servicoId: servicoId ?? undefined, data },
      }).then((r) => r.horarios),
  });
}

function useInvalidarAgenda() {
  const qc = useQueryClient();
  return () => Promise.all([qc.invalidateQueries({ queryKey: ['agendamentos'] }), qc.invalidateQueries({ queryKey: ['horarios'] }), qc.invalidateQueries({ queryKey: ['relatorios'] })]);
}

export function useAgendar() {
  const invalidar = useInvalidarAgenda();
  return useMutation({
    mutationFn: (dados: { barbeiroId: number; servicoId: number; data: string; hora: string }) =>
      http('/agendamentos', { method: 'POST', body: dados }),
    onSuccess: invalidar,
  });
}

export function useCancelarAgendamento() {
  const invalidar = useInvalidarAgenda();
  return useMutation({
    mutationFn: (id: number) => http(`/agendamentos/${id}/cancelar`, { method: 'POST' }),
    onSuccess: invalidar,
  });
}

export function useConcluirAgendamento() {
  const invalidar = useInvalidarAgenda();
  return useMutation({
    mutationFn: (id: number) => http(`/agendamentos/${id}/concluir`, { method: 'POST' }),
    onSuccess: invalidar,
  });
}
