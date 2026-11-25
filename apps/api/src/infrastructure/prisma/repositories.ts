import type { PrismaClient } from '@prisma/client';
import type { Agendamento, NovoAgendamento } from '../../domain/entities/agendamento.js';
import type { Barbeiro, DadosBarbeiro, HorarioTrabalho } from '../../domain/entities/barbeiro.js';
import type { EntradaFila, NovaEntradaFila } from '../../domain/entities/entrada-fila.js';
import type { NovoServico, Servico } from '../../domain/entities/servico.js';
import type { NovoUsuario, Usuario } from '../../domain/entities/usuario.js';
import { StatusAgendamento, StatusFila } from '../../domain/enums.js';
import { ConflictError, HorarioIndisponivelError } from '../../domain/errors/domain-errors.js';
import type {
  AgendamentoRepository,
  FiltroAgendamentos,
} from '../../domain/repositories/agendamento-repository.js';
import type { AtualizacaoBarbeiro, BarbeiroRepository } from '../../domain/repositories/barbeiro-repository.js';
import type { FilaRepository } from '../../domain/repositories/fila-repository.js';
import type { ServicoRepository } from '../../domain/repositories/servico-repository.js';
import type { UsuarioRepository } from '../../domain/repositories/usuario-repository.js';
import {
  deCentavos,
  deDataISO,
  deMinutos,
  diaParaBanco,
  incluirDadosDoBarbeiro,
  mapAgendamento,
  mapBarbeiro,
  mapEntradaFila,
  mapServico,
  mapUsuario,
  paraMinutos,
} from './mappers.js';

const MSG_ALTERADO = 'O registro foi alterado por outra pessoa. Atualize a página e tente novamente.';

export class PrismaUsuarioRepository implements UsuarioRepository {
  constructor(private readonly db: PrismaClient) {}

  async criar(novo: NovoUsuario): Promise<Usuario> {
    return mapUsuario(await this.db.usuario.create({ data: novo }));
  }

  async buscarPorId(id: number): Promise<Usuario | null> {
    const row = await this.db.usuario.findUnique({ where: { id } });
    return row ? mapUsuario(row) : null;
  }

  async buscarPorEmail(email: string): Promise<Usuario | null> {
    const row = await this.db.usuario.findUnique({ where: { email } });
    return row ? mapUsuario(row) : null;
  }

  async listarPorIds(ids: number[]): Promise<Usuario[]> {
    if (ids.length === 0) return [];
    return (await this.db.usuario.findMany({ where: { id: { in: ids } } })).map(mapUsuario);
  }
}

export class PrismaBarbeiroRepository implements BarbeiroRepository {
  constructor(private readonly db: PrismaClient) {}

  async criar(usuario: NovoUsuario, dados: DadosBarbeiro): Promise<Barbeiro> {
    const row = await this.db.usuario.create({
      data: { ...usuario, barbeiro: { create: dados } },
      include: { barbeiro: { include: incluirDadosDoBarbeiro } },
    });
    return mapBarbeiro(row.barbeiro!);
  }

  async buscarPorId(id: number): Promise<Barbeiro | null> {
    const row = await this.db.barbeiro.findUnique({ where: { id }, include: incluirDadosDoBarbeiro });
    return row ? mapBarbeiro(row) : null;
  }

  /** O id do barbeiro é o próprio id do usuário (subtipo). */
  buscarPorUsuarioId(usuarioId: number): Promise<Barbeiro | null> {
    return this.buscarPorId(usuarioId);
  }

  async listar(opcoes: { apenasAtivos?: boolean } = {}): Promise<Barbeiro[]> {
    const rows = await this.db.barbeiro.findMany({
      where: opcoes.apenasAtivos ? { usuario: { ativo: true } } : undefined,
      include: incluirDadosDoBarbeiro,
      orderBy: { usuario: { nome: 'asc' } },
    });
    return rows.map(mapBarbeiro);
  }

  async atualizar(id: number, dados: AtualizacaoBarbeiro): Promise<Barbeiro> {
    const { nome, telefone, ativo, especialidade, comissaoPercentual } = dados;
    const row = await this.db.barbeiro.update({
      where: { id },
      data: { especialidade, comissaoPercentual, usuario: { update: { nome, telefone, ativo } } },
      include: incluirDadosDoBarbeiro,
    });
    return mapBarbeiro(row);
  }

  async substituirHorarios(id: number, horarios: HorarioTrabalho[]): Promise<Barbeiro> {
    await this.db.$transaction([
      this.db.horarioTrabalho.deleteMany({ where: { barbeiroId: id } }),
      this.db.horarioTrabalho.createMany({
        data: horarios.map((h) => ({
          barbeiroId: id,
          diaSemana: diaParaBanco(h.diaSemana),
          horaInicio: deMinutos(h.inicioMin),
          horaFim: deMinutos(h.fimMin),
        })),
      }),
    ]);
    return (await this.buscarPorId(id))!;
  }
}

export class PrismaServicoRepository implements ServicoRepository {
  constructor(private readonly db: PrismaClient) {}

  async criar(novo: NovoServico): Promise<Servico> {
    const { precoCentavos, ...resto } = novo;
    return mapServico(await this.db.servico.create({ data: { ...resto, preco: deCentavos(precoCentavos) } }));
  }

  async atualizar(id: number, dados: Partial<NovoServico & { ativo: boolean }>): Promise<Servico> {
    const { precoCentavos, ...resto } = dados;
    const preco = precoCentavos === undefined ? undefined : deCentavos(precoCentavos);
    return mapServico(await this.db.servico.update({ where: { id }, data: { ...resto, preco } }));
  }

  async buscarPorId(id: number): Promise<Servico | null> {
    const row = await this.db.servico.findUnique({ where: { id } });
    return row ? mapServico(row) : null;
  }

  async listar(opcoes: { apenasAtivos?: boolean } = {}): Promise<Servico[]> {
    const rows = await this.db.servico.findMany({
      where: opcoes.apenasAtivos ? { ativo: true } : undefined,
      orderBy: { nome: 'asc' },
    });
    return rows.map(mapServico);
  }
}

const STATUS_ATIVOS = [StatusAgendamento.PENDENTE, StatusAgendamento.CONFIRMADO];

export class PrismaAgendamentoRepository implements AgendamentoRepository {
  constructor(private readonly db: PrismaClient) {}

  async criarSemConflito(novo: NovoAgendamento): Promise<Agendamento> {
    const data = deDataISO(novo.data);
    const horaInicio = deMinutos(novo.inicioMin);
    const horaFim = deMinutos(novo.fimMin);

    return this.db.$transaction(async (tx) => {
      // Serializa agendamentos concorrentes do mesmo barbeiro; o lock cai quando a transação termina.
      await tx.$queryRaw`SELECT id_barbeiro FROM barbeiro WHERE id_barbeiro = ${novo.barbeiroId} FOR UPDATE`;

      // Colunas TIME não podem ser comparadas com segurança via Date; a sobreposição é checada em minutos,
      // dentro da transação e com o barbeiro travado.
      const ativos = await tx.agendamento.findMany({
        where: { barbeiroId: novo.barbeiroId, data, status: { in: STATUS_ATIVOS } },
        select: { horaInicio: true, horaFim: true },
      });
      const conflito = ativos.some(
        (a) => paraMinutos(a.horaInicio) < novo.fimMin && paraMinutos(a.horaFim) > novo.inicioMin,
      );
      if (conflito) throw new HorarioIndisponivelError();

      const row = await tx.agendamento.create({
        data: {
          data,
          horaInicio,
          horaFim,
          clienteId: novo.clienteId,
          barbeiroId: novo.barbeiroId,
          servicoId: novo.servicoId,
          valor: deCentavos(novo.precoCentavos),
          status: StatusAgendamento.PENDENTE,
        },
      });
      return mapAgendamento(row);
    });
  }

  async buscarPorId(id: number): Promise<Agendamento | null> {
    const row = await this.db.agendamento.findUnique({ where: { id } });
    return row ? mapAgendamento(row) : null;
  }

  async listar(filtro: FiltroAgendamentos): Promise<Agendamento[]> {
    const rows = await this.db.agendamento.findMany({
      where: {
        clienteId: filtro.clienteId,
        barbeiroId: filtro.barbeiroId,
        status: filtro.status,
        data: filtro.data
          ? deDataISO(filtro.data)
          : {
              gte: filtro.de ? deDataISO(filtro.de) : undefined,
              lte: filtro.ate ? deDataISO(filtro.ate) : undefined,
            },
      },
      orderBy: [{ data: 'asc' }, { horaInicio: 'asc' }],
    });
    return rows.map(mapAgendamento);
  }

  async listarAtivosDoBarbeiro(barbeiroId: number, data: string): Promise<Agendamento[]> {
    const rows = await this.db.agendamento.findMany({
      where: { barbeiroId, data: deDataISO(data), status: { in: STATUS_ATIVOS } },
    });
    return rows.map(mapAgendamento);
  }

  async salvar(ag: Agendamento): Promise<void> {
    const { count } = await this.db.agendamento.updateMany({
      where: { id: ag.id, status: ag.statusPersistido },
      data: { status: ag.status },
    });
    if (count === 0) throw new ConflictError(MSG_ALTERADO);
  }
}

export class PrismaFilaRepository implements FilaRepository {
  constructor(private readonly db: PrismaClient) {}

  async criar(nova: NovaEntradaFila): Promise<EntradaFila> {
    return mapEntradaFila(await this.db.filaEspera.create({ data: { ...nova, status: StatusFila.AGUARDANDO } }));
  }

  async buscarPorId(id: number): Promise<EntradaFila | null> {
    const row = await this.db.filaEspera.findUnique({ where: { id } });
    return row ? mapEntradaFila(row) : null;
  }

  async listarAtivas(): Promise<EntradaFila[]> {
    const rows = await this.db.filaEspera.findMany({
      where: { status: { in: [StatusFila.AGUARDANDO, StatusFila.EM_ATENDIMENTO] } },
      orderBy: [{ horaChegada: 'asc' }, { id: 'asc' }],
    });
    return rows.map(mapEntradaFila);
  }

  async buscarAtivaDoCliente(clienteId: number): Promise<EntradaFila | null> {
    const row = await this.db.filaEspera.findFirst({
      where: { clienteId, status: { in: [StatusFila.AGUARDANDO, StatusFila.EM_ATENDIMENTO] } },
    });
    return row ? mapEntradaFila(row) : null;
  }

  async salvar(entrada: EntradaFila): Promise<void> {
    const { count } = await this.db.filaEspera.updateMany({
      where: { id: entrada.id, status: entrada.statusPersistido },
      data: { status: entrada.status, barbeiroId: entrada.barbeiroId },
    });
    if (count === 0) throw new ConflictError(MSG_ALTERADO);
  }
}
