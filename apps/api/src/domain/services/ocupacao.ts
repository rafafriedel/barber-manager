import type { Agendamento } from '../entities/agendamento.js';
import type { Barbeiro } from '../entities/barbeiro.js';
import { diaDaSemana, listarDatas } from '../time.js';

export interface OcupacaoBarbeiro {
  barbeiroId: number;
  nome: string;
  atendimentosRealizados: number;
  cancelamentos: number;
  minutosAgendados: number;
  minutosDisponiveis: number;
  /** Minutos agendados (confirmados e concluídos) sobre o expediente do período, de 0 a 100. */
  ocupacaoPercentual: number;
}

export function minutosDeExpediente(barbeiro: Barbeiro, de: string, ate: string): number {
  return listarDatas(de, ate).reduce((total, data) => {
    const dia = diaDaSemana(data);
    return total + barbeiro.horarios.filter((h) => h.diaSemana === dia).reduce((s, h) => s + (h.fimMin - h.inicioMin), 0);
  }, 0);
}

export function calcularOcupacao(barbeiro: Barbeiro, agendamentos: readonly Agendamento[], de: string, ate: string): OcupacaoBarbeiro {
  const doBarbeiro = agendamentos.filter((a) => a.barbeiroId === barbeiro.id);
  const realizados = doBarbeiro.filter((a) => a.status === 'CONCLUIDO');
  const ocupados = doBarbeiro.filter((a) => a.status === 'CONFIRMADO' || a.status === 'CONCLUIDO');

  const minutosAgendados = ocupados.reduce((s, a) => s + (a.fimMin - a.inicioMin), 0);
  const minutosDisponiveis = minutosDeExpediente(barbeiro, de, ate);

  return {
    barbeiroId: barbeiro.id,
    nome: barbeiro.nome,
    atendimentosRealizados: realizados.length,
    cancelamentos: doBarbeiro.filter((a) => a.status === 'CANCELADO').length,
    minutosAgendados,
    minutosDisponiveis,
    ocupacaoPercentual:
      minutosDisponiveis === 0 ? 0 : Math.min(100, Math.round((minutosAgendados / minutosDisponiveis) * 100)),
  };
}
