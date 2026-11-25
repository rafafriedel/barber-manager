import type { EntradaFila } from '../../../domain/entities/entrada-fila.js';
import type { Ator } from '../../../domain/entities/usuario.js';
import { Perfil, StatusFila } from '../../../domain/enums.js';
import {
  BusinessRuleError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../../domain/errors/domain-errors.js';
import type { BarbeiroRepository } from '../../../domain/repositories/barbeiro-repository.js';
import type { FilaRepository } from '../../../domain/repositories/fila-repository.js';
import type { ServicoRepository } from '../../../domain/repositories/servico-repository.js';
import type { UsuarioRepository } from '../../../domain/repositories/usuario-repository.js';
import { exigirPerfil } from '../../authorization.js';
import type { UseCase } from '../../use-case.js';
import type { EntradaFilaDetalhada, FilaView } from './fila-view.js';

async function visaoDe(view: FilaView, filas: FilaRepository, id: number): Promise<EntradaFilaDetalhada> {
  const ativas = await filas.listarAtivas();
  const visao = (await view.montar(ativas)).find((e) => e.id === id);
  if (!visao) throw new NotFoundError('Entrada da fila');
  return visao;
}

export interface EntrarNaFilaInput {
  ator: Ator;
  servicoId: number;
}

/** Caso de uso "Entrar na Fila de Espera": exige cliente cadastrado (id_cliente é obrigatório no modelo). */
export class EntrarNaFila implements UseCase<EntrarNaFilaInput, EntradaFilaDetalhada> {
  constructor(
    private readonly filas: FilaRepository,
    private readonly servicos: ServicoRepository,
    private readonly usuarios: UsuarioRepository,
    private readonly view: FilaView,
  ) {}

  async execute({ ator, servicoId }: EntrarNaFilaInput): Promise<EntradaFilaDetalhada> {
    exigirPerfil(ator, Perfil.CLIENTE);
    const servico = await this.servicos.buscarPorId(servicoId);
    if (!servico || !servico.ativo) throw new NotFoundError('Serviço');

    const cliente = await this.usuarios.buscarPorId(ator.id);
    if (!cliente) throw new NotFoundError('Cliente');
    if (await this.filas.buscarAtivaDoCliente(cliente.id)) {
      throw new ConflictError('Você já está na fila de espera.');
    }

    const entrada = await this.filas.criar({ clienteId: cliente.id, servicoId });
    return visaoDe(this.view, this.filas, entrada.id);
  }
}

export class ListarFila implements UseCase<{ ator: Ator }, EntradaFilaDetalhada[]> {
  constructor(
    private readonly filas: FilaRepository,
    private readonly view: FilaView,
  ) {}

  async execute({ ator }: { ator: Ator }): Promise<EntradaFilaDetalhada[]> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR, Perfil.BARBEIRO);
    return this.view.montar(await this.filas.listarAtivas());
  }
}

/** Caso de uso "Consultar Posição na Fila". */
export class ConsultarPosicaoNaFila implements UseCase<{ ator: Ator }, EntradaFilaDetalhada> {
  constructor(
    private readonly filas: FilaRepository,
    private readonly view: FilaView,
  ) {}

  async execute({ ator }: { ator: Ator }): Promise<EntradaFilaDetalhada> {
    exigirPerfil(ator, Perfil.CLIENTE);
    const entrada = await this.filas.buscarAtivaDoCliente(ator.id);
    if (!entrada) throw new NotFoundError('Entrada na fila');
    return visaoDe(this.view, this.filas, entrada.id);
  }
}

export interface ChamarProximoInput {
  ator: Ator;
  /** Obrigatório para o administrador; o barbeiro sempre chama para si. */
  barbeiroId?: number;
}

/** Parte de "Gerenciar Fila de Espera": chama o próximo cliente para um barbeiro livre. */
export class ChamarProximo implements UseCase<ChamarProximoInput, EntradaFilaDetalhada> {
  constructor(
    private readonly filas: FilaRepository,
    private readonly barbeiros: BarbeiroRepository,
    private readonly view: FilaView,
  ) {}

  async execute({ ator, barbeiroId }: ChamarProximoInput): Promise<EntradaFilaDetalhada> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR, Perfil.BARBEIRO);
    const barbeiro =
      ator.perfil === Perfil.BARBEIRO
        ? await this.barbeiros.buscarPorUsuarioId(ator.id)
        : barbeiroId
          ? await this.barbeiros.buscarPorId(barbeiroId)
          : null;
    if (!barbeiro || !barbeiro.ativo) throw new NotFoundError('Barbeiro');

    const ativas = await this.filas.listarAtivas();
    if (ativas.some((e) => e.status === StatusFila.EM_ATENDIMENTO && e.barbeiroId === barbeiro.id)) {
      throw new BusinessRuleError('Este barbeiro já está atendendo alguém da fila.');
    }
    const proximo = ativas.find((e) => e.status === StatusFila.AGUARDANDO);
    if (!proximo) throw new BusinessRuleError('Não há clientes aguardando na fila.');

    proximo.chamar(barbeiro.id);
    await this.filas.salvar(proximo);
    return visaoDe(this.view, this.filas, proximo.id);
  }
}

async function carregar(filas: FilaRepository, id: number): Promise<EntradaFila> {
  const entrada = await filas.buscarPorId(id);
  if (!entrada) throw new NotFoundError('Entrada da fila');
  return entrada;
}

/** Finaliza o atendimento de quem foi chamado (EM_ATENDIMENTO → ATENDIDO). */
export class ConcluirAtendimentoDaFila implements UseCase<{ ator: Ator; id: number }, void> {
  constructor(
    private readonly filas: FilaRepository,
    private readonly barbeiros: BarbeiroRepository,
  ) {}

  async execute({ ator, id }: { ator: Ator; id: number }): Promise<void> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR, Perfil.BARBEIRO);
    const entrada = await carregar(this.filas, id);
    if (ator.perfil === Perfil.BARBEIRO) {
      const proprio = await this.barbeiros.buscarPorUsuarioId(ator.id);
      if (!proprio || entrada.barbeiroId !== proprio.id) throw new ForbiddenError();
    }
    entrada.concluir();
    await this.filas.salvar(entrada);
  }
}

export class DesistirDaFila implements UseCase<{ ator: Ator; id: number }, void> {
  constructor(private readonly filas: FilaRepository) {}

  async execute({ ator, id }: { ator: Ator; id: number }): Promise<void> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR, Perfil.CLIENTE);
    const entrada = await carregar(this.filas, id);
    if (ator.perfil === Perfil.CLIENTE && entrada.clienteId !== ator.id) throw new ForbiddenError();
    entrada.desistir();
    await this.filas.salvar(entrada);
  }
}
