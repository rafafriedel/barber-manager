export const Perfil = {
  CLIENTE: 'CLIENTE',
  BARBEIRO: 'BARBEIRO',
  ADMINISTRADOR: 'ADMINISTRADOR',
} as const;
export type Perfil = (typeof Perfil)[keyof typeof Perfil];

export const StatusAgendamento = {
  PENDENTE: 'PENDENTE',
  CONFIRMADO: 'CONFIRMADO',
  CONCLUIDO: 'CONCLUIDO',
  CANCELADO: 'CANCELADO',
} as const;
export type StatusAgendamento = (typeof StatusAgendamento)[keyof typeof StatusAgendamento];

export const StatusFila = {
  AGUARDANDO: 'AGUARDANDO',
  EM_ATENDIMENTO: 'EM_ATENDIMENTO',
  ATENDIDO: 'ATENDIDO',
  DESISTIU: 'DESISTIU',
} as const;
export type StatusFila = (typeof StatusFila)[keyof typeof StatusFila];
