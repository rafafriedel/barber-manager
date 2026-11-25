/**
 * Estima a espera de quem está na posição `posicao` (1 = próximo da fila):
 * soma a duração dos atendimentos à frente e divide pelos barbeiros disponíveis.
 */
export function estimarEsperaMinutos(duracoesDaFrente: readonly number[], barbeirosAtivos: number): number {
  const total = duracoesDaFrente.reduce((acc, d) => acc + d, 0);
  return Math.ceil(total / Math.max(1, barbeirosAtivos));
}
