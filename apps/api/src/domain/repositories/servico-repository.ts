import type { NovoServico, Servico } from '../entities/servico.js';

export interface ServicoRepository {
  criar(novo: NovoServico): Promise<Servico>;
  atualizar(id: number, dados: Partial<NovoServico & { ativo: boolean }>): Promise<Servico>;
  buscarPorId(id: number): Promise<Servico | null>;
  listar(opcoes?: { apenasAtivos?: boolean }): Promise<Servico[]>;
}
