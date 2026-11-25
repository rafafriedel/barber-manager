export interface HorarioTrabalho {
  /** 0 = domingo ... 6 = sábado */
  diaSemana: number;
  inicioMin: number;
  fimMin: number;
}

export interface Barbeiro {
  id: number;
  usuarioId: number;
  nome: string;
  email: string;
  telefone: string;
  ativo: boolean;
  especialidade: string;
  comissaoPercentual: number;
  horarios: HorarioTrabalho[];
}

export interface DadosBarbeiro {
  especialidade: string;
  comissaoPercentual: number;
}
