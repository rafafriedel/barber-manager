import { Agendamento, type NovoAgendamento } from '../../src/domain/entities/agendamento.js';
import type { Barbeiro, DadosBarbeiro, HorarioTrabalho } from '../../src/domain/entities/barbeiro.js';
import { EntradaFila, type NovaEntradaFila } from '../../src/domain/entities/entrada-fila.js';
import type { NovoServico, Servico } from '../../src/domain/entities/servico.js';
import type { NovoUsuario, Usuario } from '../../src/domain/entities/usuario.js';
import { StatusFila } from '../../src/domain/enums.js';
import { HorarioIndisponivelError } from '../../src/domain/errors/domain-errors.js';
import type { AgendamentoRepository, FiltroAgendamentos } from '../../src/domain/repositories/agendamento-repository.js';
import type { AtualizacaoBarbeiro, BarbeiroRepository } from '../../src/domain/repositories/barbeiro-repository.js';
import type { FilaRepository } from '../../src/domain/repositories/fila-repository.js';
import type { ServicoRepository } from '../../src/domain/repositories/servico-repository.js';
import type { UsuarioRepository } from '../../src/domain/repositories/usuario-repository.js';
import type { Clock, PasswordHasher } from '../../src/application/ports/ports.js';
import type { Repositories } from '../../src/container.js';

export class InMemoryUsuarioRepository implements UsuarioRepository {
  readonly itens: Usuario[] = [];
  private seq = 1;

  async criar(novo: NovoUsuario) {
    const u: Usuario = { ...novo, id: this.seq++, ativo: true };
    this.itens.push(u);
    return u;
  }
  async buscarPorId(id: number) { return this.itens.find((u) => u.id === id) ?? null; }
  async buscarPorEmail(email: string) { return this.itens.find((u) => u.email === email) ?? null; }
  async listarPorIds(ids: number[]) { return this.itens.filter((u) => ids.includes(u.id)); }
}

export class InMemoryBarbeiroRepository implements BarbeiroRepository {
  readonly itens: Barbeiro[] = [];
  private seq = 1;
  constructor(private readonly usuarios: InMemoryUsuarioRepository) {}

  async criar(usuario: NovoUsuario, dados: DadosBarbeiro) {
    const u = await this.usuarios.criar(usuario);
    const b: Barbeiro = {
      id: this.seq++, usuarioId: u.id, nome: u.nome, email: u.email, telefone: u.telefone,
      ativo: true, ...dados, horarios: [],
    };
    this.itens.push(b);
    return b;
  }
  async buscarPorId(id: number) { return this.itens.find((b) => b.id === id) ?? null; }
  async buscarPorUsuarioId(usuarioId: number) { return this.itens.find((b) => b.usuarioId === usuarioId) ?? null; }
  async listar(opcoes: { apenasAtivos?: boolean } = {}) {
    return this.itens.filter((b) => !opcoes.apenasAtivos || b.ativo);
  }
  async atualizar(id: number, dados: AtualizacaoBarbeiro) {
    const b = (await this.buscarPorId(id))!;
    Object.assign(b, Object.fromEntries(Object.entries(dados).filter(([, v]) => v !== undefined)));
    return b;
  }
  async substituirHorarios(id: number, horarios: HorarioTrabalho[]) {
    const b = (await this.buscarPorId(id))!;
    b.horarios = horarios;
    return b;
  }
}

export class InMemoryServicoRepository implements ServicoRepository {
  readonly itens: Servico[] = [];
  private seq = 1;

  async criar(novo: NovoServico) {
    const s: Servico = { ...novo, id: this.seq++, ativo: true };
    this.itens.push(s);
    return s;
  }
  async atualizar(id: number, dados: Partial<NovoServico & { ativo: boolean }>) {
    const s = (await this.buscarPorId(id))!;
    Object.assign(s, dados);
    return s;
  }
  async buscarPorId(id: number) { return this.itens.find((s) => s.id === id) ?? null; }
  async listar(opcoes: { apenasAtivos?: boolean } = {}) {
    return this.itens.filter((s) => !opcoes.apenasAtivos || s.ativo);
  }
}

export class InMemoryAgendamentoRepository implements AgendamentoRepository {
  readonly itens: Agendamento[] = [];
  private seq = 1;

  async criarSemConflito(novo: NovoAgendamento) {
    const candidato = new Agendamento({ ...novo, id: 0, status: 'PENDENTE' });
    if (!candidato.verificarDisponibilidade(this.itens)) throw new HorarioIndisponivelError();
    const ag = new Agendamento({ ...novo, id: this.seq++, status: 'PENDENTE' });
    this.itens.push(ag);
    return ag;
  }
  async buscarPorId(id: number) { return this.itens.find((a) => a.id === id) ?? null; }
  async listar(f: FiltroAgendamentos) {
    return this.itens
      .filter((a) => (!f.clienteId || a.clienteId === f.clienteId)
        && (!f.barbeiroId || a.barbeiroId === f.barbeiroId)
        && (!f.data || a.data === f.data)
        && (!f.status || a.status === f.status))
      .sort((a, b) => a.data.localeCompare(b.data) || a.inicioMin - b.inicioMin);
  }
  async listarAtivosDoBarbeiro(barbeiroId: number, data: string) {
    return this.itens.filter((a) => a.barbeiroId === barbeiroId && a.data === data && a.ocupaHorario);
  }
  async salvar() { /* a instância em memória já é a fonte de verdade */ }
}

export class InMemoryFilaRepository implements FilaRepository {
  readonly itens: EntradaFila[] = [];
  private seq = 1;

  async criar(nova: NovaEntradaFila) {
    const e = new EntradaFila({
      ...nova, id: this.seq++, barbeiroId: null, horaChegada: new Date(Date.now() + this.seq), status: StatusFila.AGUARDANDO,
    });
    this.itens.push(e);
    return e;
  }
  async buscarPorId(id: number) { return this.itens.find((e) => e.id === id) ?? null; }
  async listarAtivas() {
    return this.itens
      .filter((e) => e.status === 'AGUARDANDO' || e.status === 'EM_ATENDIMENTO')
      .sort((a, b) => a.horaChegada.getTime() - b.horaChegada.getTime());
  }
  async buscarAtivaDoCliente(clienteId: number) {
    return (await this.listarAtivas()).find((e) => e.clienteId === clienteId) ?? null;
  }
  async salvar() { /* a instância em memória já é a fonte de verdade */ }
}

export function criarRepositorios(): Repositories & { memoria: { agendamentos: InMemoryAgendamentoRepository } } {
  const usuarios = new InMemoryUsuarioRepository();
  const barbeiros = new InMemoryBarbeiroRepository(usuarios);
  const servicos = new InMemoryServicoRepository();
  const agendamentos = new InMemoryAgendamentoRepository();
  return {
    usuarios,
    barbeiros,
    servicos,
    agendamentos,
    fila: new InMemoryFilaRepository(),
    memoria: { agendamentos },
  };
}

export class FakeHasher implements PasswordHasher {
  async hash(senha: string) { return `hash:${senha}`; }
  async compare(senha: string, hash: string) { return hash === `hash:${senha}`; }
}

/** Relógio fixo: 2030-01-07 (segunda-feira) às 10:00. */
export class FixedClock implements Clock {
  constructor(private readonly dia = '2030-01-07', private readonly minuto = 10 * 60) {}
  agora() { return new Date(`${this.dia}T13:00:00Z`); }
  hoje() { return this.dia; }
  minutoAtual() { return this.minuto; }
}
