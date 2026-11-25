import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ApiError, http } from '../../shared/api/http';
import type { EntradaFila } from '../../shared/api/types';

/** A fila muda o tempo todo; atualiza sozinha enquanto a tela está aberta. */
const INTERVALO_ATUALIZACAO_MS = 10_000;

export function useFila(habilitado = true) {
  return useQuery({
    queryKey: ['fila', 'geral'],
    enabled: habilitado,
    queryFn: () => http<EntradaFila[]>('/fila'),
    refetchInterval: INTERVALO_ATUALIZACAO_MS,
  });
}

/** Retorna null quando o cliente não está na fila (a API responde 404). */
export function useMinhaPosicao() {
  return useQuery({
    queryKey: ['fila', 'minha'],
    refetchInterval: INTERVALO_ATUALIZACAO_MS,
    retry: false,
    queryFn: async () => {
      try {
        return await http<EntradaFila>('/fila/minha-posicao');
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) return null;
        throw e;
      }
    },
  });
}

function useInvalidarFila() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['fila'] });
}

export function useEntrarNaFila() {
  const invalidar = useInvalidarFila();
  return useMutation({
    mutationFn: (dados: { servicoId: number }) => http<EntradaFila>('/fila', { method: 'POST', body: dados }),
    onSuccess: invalidar,
  });
}

export function useChamarProximo() {
  const invalidar = useInvalidarFila();
  return useMutation({
    mutationFn: (barbeiroId?: number) => http<EntradaFila>('/fila/chamar-proximo', { method: 'POST', body: { barbeiroId } }),
    onSuccess: invalidar,
  });
}

export function useConcluirDaFila() {
  const invalidar = useInvalidarFila();
  return useMutation({
    mutationFn: (id: number) => http(`/fila/${id}/concluir`, { method: 'POST' }),
    onSuccess: invalidar,
  });
}

export function useDesistirDaFila() {
  const invalidar = useInvalidarFila();
  return useMutation({
    mutationFn: (id: number) => http(`/fila/${id}/desistir`, { method: 'POST' }),
    onSuccess: invalidar,
  });
}
