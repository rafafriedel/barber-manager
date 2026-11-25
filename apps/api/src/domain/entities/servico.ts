export interface Servico {
  id: number;
  nome: string;
  duracaoMinutos: number;
  precoCentavos: number;
  ativo: boolean;
}

export type NovoServico = Omit<Servico, 'id' | 'ativo'>;
