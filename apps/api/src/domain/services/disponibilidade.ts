export interface Intervalo {
  inicioMin: number;
  fimMin: number;
}

export interface ParametrosDisponibilidade {
  /** Janelas de trabalho do barbeiro naquele dia da semana. */
  janelas: readonly Intervalo[];
  /** Intervalos já ocupados por agendamentos ativos. */
  ocupados: readonly Intervalo[];
  duracaoMin: number;
  /** Granularidade em que os horários são ofertados. */
  passoMin?: number;
  /** Ignora horários que começam antes disso (ex.: agora, quando a data é hoje). */
  inicioMinimoMin?: number;
}

const PASSO_PADRAO_MIN = 30;

/**
 * Fonte única de verdade para "este horário pode ser agendado?".
 * É usada tanto para ofertar horários quanto para validar um pedido de agendamento.
 */
export function gerarHorariosDisponiveis(p: ParametrosDisponibilidade): number[] {
  const passo = p.passoMin ?? PASSO_PADRAO_MIN;
  const minimo = p.inicioMinimoMin ?? 0;
  const inicios = new Set<number>();

  for (const janela of p.janelas) {
    for (let inicio = janela.inicioMin; inicio + p.duracaoMin <= janela.fimMin; inicio += passo) {
      const fim = inicio + p.duracaoMin;
      const livre = !p.ocupados.some((o) => o.inicioMin < fim && o.fimMin > inicio);
      if (livre && inicio >= minimo) inicios.add(inicio);
    }
  }

  return [...inicios].sort((a, b) => a - b);
}
