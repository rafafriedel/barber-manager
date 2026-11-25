import type { Ator } from '../../../domain/entities/usuario.js';
import type { NovoServico, Servico } from '../../../domain/entities/servico.js';
import { Perfil } from '../../../domain/enums.js';
import { NotFoundError } from '../../../domain/errors/domain-errors.js';
import type { ServicoRepository } from '../../../domain/repositories/servico-repository.js';
import { exigirPerfil } from '../../authorization.js';
import type { UseCase } from '../../use-case.js';

export class CadastrarServico implements UseCase<{ ator: Ator; dados: NovoServico }, Servico> {
  constructor(private readonly servicos: ServicoRepository) {}

  async execute({ ator, dados }: { ator: Ator; dados: NovoServico }): Promise<Servico> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR);
    return this.servicos.criar({ ...dados, nome: dados.nome.trim() });
  }
}

export interface AtualizarServicoInput {
  ator: Ator;
  id: number;
  dados: Partial<NovoServico & { ativo: boolean }>;
}

export class AtualizarServico implements UseCase<AtualizarServicoInput, Servico> {
  constructor(private readonly servicos: ServicoRepository) {}

  async execute({ ator, id, dados }: AtualizarServicoInput): Promise<Servico> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR);
    if (!(await this.servicos.buscarPorId(id))) throw new NotFoundError('Serviço');
    return this.servicos.atualizar(id, dados);
  }
}

export class ListarServicos implements UseCase<{ ator: Ator }, Servico[]> {
  constructor(private readonly servicos: ServicoRepository) {}

  /** Administradores veem também os serviços inativos. */
  async execute({ ator }: { ator: Ator }): Promise<Servico[]> {
    return this.servicos.listar({ apenasAtivos: ator.perfil !== Perfil.ADMINISTRADOR });
  }
}
