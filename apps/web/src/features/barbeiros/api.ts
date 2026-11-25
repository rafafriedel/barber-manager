import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { http } from '../../shared/api/http';
import type { Barbeiro, HorarioTrabalho } from '../../shared/api/types';

export interface DadosNovoBarbeiro {
  nome: string;
  email: string;
  senha: string;
  telefone: string;
  especialidade: string;
  comissaoPercentual: number;
}

export function useBarbeiros() {
  return useQuery({ queryKey: ['barbeiros'], queryFn: () => http<Barbeiro[]>('/barbeiros') });
}

export function useCadastrarBarbeiro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (dados: DadosNovoBarbeiro) => http<Barbeiro>('/barbeiros', { method: 'POST', body: dados }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['barbeiros'] }),
  });
}

export function useAtualizarBarbeiro() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...dados }: { id: number; ativo?: boolean; comissaoPercentual?: number; especialidade?: string }) =>
      http<Barbeiro>(`/barbeiros/${id}`, { method: 'PATCH', body: dados }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['barbeiros'] }),
  });
}

export function useDefinirHorarios() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, horarios }: { id: number; horarios: HorarioTrabalho[] }) =>
      http<Barbeiro>(`/barbeiros/${id}/horarios`, { method: 'PUT', body: { horarios } }),
    onSuccess: () => Promise.all([qc.invalidateQueries({ queryKey: ['barbeiros'] }), qc.invalidateQueries({ queryKey: ['horarios'] })]),
  });
}
