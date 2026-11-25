export type Perfil = 'CLIENTE' | 'BARBEIRO' | 'ADMINISTRADOR';
export type StatusAgendamento = 'PENDENTE' | 'CONFIRMADO' | 'CONCLUIDO' | 'CANCELADO';
export type StatusFila = 'AGUARDANDO' | 'EM_ATENDIMENTO' | 'ATENDIDO' | 'DESISTIU';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  telefone: string;
  perfil: Perfil;
  ativo: boolean;
  barbeiroId?: number;
}

export interface Sessao {
  usuario: Usuario;
  token: string;
}

export interface Servico {
  id: number;
  nome: string;
  duracaoMinutos: number;
  precoCentavos: number;
  ativo: boolean;
}

export interface HorarioTrabalho {
  diaSemana: number;
  inicio: string;
  fim: string;
}

export interface Barbeiro {
  id: number;
  nome: string;
  especialidade: string;
  ativo: boolean;
  horarios: HorarioTrabalho[];
  /** Presentes apenas para administradores. */
  email?: string;
  telefone?: string;
  comissaoPercentual?: number;
}

export interface Agendamento {
  id: number;
  data: string;
  inicio: string;
  fim: string;
  status: StatusAgendamento;
  precoCentavos: number;
  cliente: { id: number; nome: string };
  barbeiro: { id: number; nome: string };
  servico: { id: number; nome: string };
}

export interface EntradaFila {
  id: number;
  nomeCliente: string;
  clienteId: number;
  status: StatusFila;
  horaChegada: string;
  servico: { id: number; nome: string };
  barbeiro: { id: number; nome: string } | null;
  posicao: number | null;
  esperaEstimadaMin: number | null;
}

export interface OcupacaoBarbeiro {
  barbeiroId: number;
  nome: string;
  atendimentosRealizados: number;
  cancelamentos: number;
  minutosAgendados: number;
  minutosDisponiveis: number;
  ocupacaoPercentual: number;
}

export interface RelatorioGerencial {
  periodo: { de: string; ate: string };
  totais: { agendamentos: number; atendimentosRealizados: number; cancelamentos: number };
  porBarbeiro: OcupacaoBarbeiro[];
}
