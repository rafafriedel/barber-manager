import type { Agendamento } from '../../../domain/entities/agendamento.js';
import type { Ator } from '../../../domain/entities/usuario.js';
import { Perfil, type StatusAgendamento } from '../../../domain/enums.js';
import {
  ForbiddenError,
  HorarioIndisponivelError,
  NotFoundError,
  ValidationError,
} from '../../../domain/errors/domain-errors.js';
import type { AgendamentoRepository, FiltroAgendamentos } from '../../../domain/repositories/agendamento-repository.js';
import type { BarbeiroRepository } from '../../../domain/repositories/barbeiro-repository.js';
import type { ServicoRepository } from '../../../domain/repositories/servico-repository.js';
import type { UsuarioRepository } from '../../../domain/repositories/usuario-repository.js';
import { horaParaMinutos, minutosParaHora } from '../../../domain/time.js';
import { exigirPerfil } from '../../authorization.js';
import type { UseCase } from '../../use-case.js';
import type { DisponibilidadeBarbeiro } from './disponibilidade-barbeiro.js';

async function carregarBarbeiroAtivo(barbeiros: BarbeiroRepository, id: number) {
  const barbeiro = await barbeiros.buscarPorId(id);
  if (!barbeiro || !barbeiro.ativo) throw new NotFoundError('Barbeiro');
  return barbeiro;
}

async function carregarServicoAtivo(servicos: ServicoRepository, id: number) {
  const servico = await servicos.buscarPorId(id);
  if (!servico || !servico.ativo) throw new NotFoundError('Serviço');
  return servico;
}

export interface ConsultarHorariosInput {
  barbeiroId: number;
  servicoId: number;
  data: string;
}

export class ConsultarHorariosDisponiveis implements UseCase<ConsultarHorariosInput, string[]> {
  constructor(
    private readonly barbeiros: BarbeiroRepository,
    private readonly servicos: ServicoRepository,
    private readonly disponibilidade: DisponibilidadeBarbeiro,
  ) {}

  async execute({ barbeiroId, servicoId, data }: ConsultarHorariosInput): Promise<string[]> {
    const barbeiro = await carregarBarbeiroAtivo(this.barbeiros, barbeiroId);
    const servico = await carregarServicoAtivo(this.servicos, servicoId);
    const livres = await this.disponibilidade.horariosLivres(barbeiro, data, servico.duracaoMinutos);
    return livres.map(minutosParaHora);
  }
}

export interface AgendarHorarioInput {
  ator: Ator;
  barbeiroId: number;
  servicoId: number;
  data: string;
  hora: string;
  /** Obrigatório apenas quando o administrador agenda em nome de um cliente. */
  clienteId?: number;
}

/** Caso de uso "Agendar Horário" (fluxo do diagrama de atividades: PENDENTE → CONFIRMADO). */
export class AgendarHorario implements UseCase<AgendarHorarioInput, Agendamento> {
  constructor(
    private readonly agendamentos: AgendamentoRepository,
    private readonly barbeiros: BarbeiroRepository,
    private readonly servicos: ServicoRepository,
    private readonly usuarios: UsuarioRepository,
    private readonly disponibilidade: DisponibilidadeBarbeiro,
  ) {}

  async execute(input: AgendarHorarioInput): Promise<Agendamento> {
    const { ator } = input;
    exigirPerfil(ator, Perfil.CLIENTE, Perfil.ADMINISTRADOR);
    const clienteId = await this.resolverCliente(input);

    const barbeiro = await carregarBarbeiroAtivo(this.barbeiros, input.barbeiroId);
    const servico = await carregarServicoAtivo(this.servicos, input.servicoId);

    const inicioMin = horaParaMinutos(input.hora);
    const livres = await this.disponibilidade.horariosLivres(barbeiro, input.data, servico.duracaoMinutos);
    if (!livres.includes(inicioMin)) throw new HorarioIndisponivelError();

    const agendamento = await this.agendamentos.criarSemConflito({
      clienteId,
      barbeiroId: barbeiro.id,
      servicoId: servico.id,
      data: input.data,
      inicioMin,
      fimMin: inicioMin + servico.duracaoMinutos,
      precoCentavos: servico.precoCentavos,
    });

    agendamento.confirmar();
    await this.agendamentos.salvar(agendamento);
    return agendamento;
  }

  private async resolverCliente({ ator, clienteId }: AgendarHorarioInput): Promise<number> {
    if (ator.perfil === Perfil.CLIENTE) return ator.id;
    if (!clienteId) throw new ValidationError('Informe o cliente para o agendamento.');
    const cliente = await this.usuarios.buscarPorId(clienteId);
    if (!cliente || cliente.perfil !== Perfil.CLIENTE || !cliente.ativo) throw new NotFoundError('Cliente');
    return cliente.id;
  }
}

export class CancelarAgendamento implements UseCase<{ ator: Ator; id: number }, Agendamento> {
  constructor(private readonly agendamentos: AgendamentoRepository) {}

  async execute({ ator, id }: { ator: Ator; id: number }): Promise<Agendamento> {
    exigirPerfil(ator, Perfil.CLIENTE, Perfil.ADMINISTRADOR);
    const agendamento = await this.agendamentos.buscarPorId(id);
    if (!agendamento) throw new NotFoundError('Agendamento');
    if (ator.perfil === Perfil.CLIENTE && agendamento.clienteId !== ator.id) throw new ForbiddenError();

    agendamento.cancelar();
    await this.agendamentos.salvar(agendamento);
    return agendamento;
  }
}

export interface ConcluirAtendimentoInput {
  ator: Ator;
  id: number;
}

/** Caso de uso "Concluir Atendimento": o barbeiro (ou o administrador) marca o agendamento como CONCLUIDO. */
export class ConcluirAtendimento implements UseCase<ConcluirAtendimentoInput, Agendamento> {
  constructor(
    private readonly agendamentos: AgendamentoRepository,
    private readonly barbeiros: BarbeiroRepository,
  ) {}

  async execute({ ator, id }: ConcluirAtendimentoInput): Promise<Agendamento> {
    exigirPerfil(ator, Perfil.BARBEIRO, Perfil.ADMINISTRADOR);

    const agendamento = await this.agendamentos.buscarPorId(id);
    if (!agendamento) throw new NotFoundError('Agendamento');
    const barbeiro = await this.barbeiros.buscarPorId(agendamento.barbeiroId);
    if (!barbeiro) throw new NotFoundError('Barbeiro');
    if (ator.perfil === Perfil.BARBEIRO && barbeiro.usuarioId !== ator.id) throw new ForbiddenError();

    agendamento.concluir();
    await this.agendamentos.salvar(agendamento);
    return agendamento;
  }
}

export interface AgendamentoDetalhado {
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

export interface ListarAgendamentosInput {
  ator: Ator;
  filtro: Pick<FiltroAgendamentos, 'data' | 'status' | 'barbeiroId' | 'clienteId'>;
}

/**
 * Cobre "Consultar Agenda do Dia" (barbeiro), "Consultar Histórico de Serviços" (cliente)
 * e a visão geral do administrador: o escopo de cada perfil é imposto aqui, não pelo cliente da API.
 */
export class ListarAgendamentos implements UseCase<ListarAgendamentosInput, AgendamentoDetalhado[]> {
  constructor(
    private readonly agendamentos: AgendamentoRepository,
    private readonly barbeiros: BarbeiroRepository,
    private readonly servicos: ServicoRepository,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async execute({ ator, filtro }: ListarAgendamentosInput): Promise<AgendamentoDetalhado[]> {
    const lista = await this.agendamentos.listar(await this.aplicarEscopo(ator, filtro));
    return this.detalhar(lista);
  }

  private async aplicarEscopo(ator: Ator, filtro: ListarAgendamentosInput['filtro']): Promise<FiltroAgendamentos> {
    switch (ator.perfil) {
      case Perfil.CLIENTE:
        return { ...filtro, clienteId: ator.id };
      case Perfil.BARBEIRO: {
        const proprio = await this.barbeiros.buscarPorUsuarioId(ator.id);
        if (!proprio) throw new NotFoundError('Barbeiro');
        return { ...filtro, barbeiroId: proprio.id };
      }
      default:
        return filtro;
    }
  }

  private async detalhar(lista: Agendamento[]): Promise<AgendamentoDetalhado[]> {
    const [clientes, barbeiros, servicos] = await Promise.all([
      this.usuarios.listarPorIds([...new Set(lista.map((a) => a.clienteId))]),
      this.barbeiros.listar(),
      this.servicos.listar(),
    ]);
    const nomeCliente = new Map(clientes.map((c) => [c.id, c.nome]));
    const nomeBarbeiro = new Map(barbeiros.map((b) => [b.id, b.nome]));
    const nomeServico = new Map(servicos.map((s) => [s.id, s.nome]));

    return lista.map((a) => ({
      id: a.id,
      data: a.data,
      inicio: minutosParaHora(a.inicioMin),
      fim: minutosParaHora(a.fimMin),
      status: a.status,
      precoCentavos: a.precoCentavos,
      cliente: { id: a.clienteId, nome: nomeCliente.get(a.clienteId) ?? '—' },
      barbeiro: { id: a.barbeiroId, nome: nomeBarbeiro.get(a.barbeiroId) ?? '—' },
      servico: { id: a.servicoId, nome: nomeServico.get(a.servicoId) ?? '—' },
    }));
  }
}
