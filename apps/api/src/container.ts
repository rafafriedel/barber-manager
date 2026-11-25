import type { PasswordHasher, TokenService, Clock } from './application/ports/ports.js';
import { DisponibilidadeBarbeiro } from './application/use-cases/agendamentos/disponibilidade-barbeiro.js';
import {
  AgendarHorario,
  CancelarAgendamento,
  ConcluirAtendimento,
  ConsultarHorariosDisponiveis,
  ListarAgendamentos,
} from './application/use-cases/agendamentos/agendamentos.js';
import { Autenticar, ObterUsuarioAtual, RegistrarCliente } from './application/use-cases/auth/auth.js';
import {
  AtualizarBarbeiro,
  CadastrarBarbeiro,
  DefinirHorariosTrabalho,
  ListarBarbeiros,
} from './application/use-cases/barbeiros/barbeiros.js';
import {
  ChamarProximo,
  ConcluirAtendimentoDaFila,
  ConsultarPosicaoNaFila,
  DesistirDaFila,
  EntrarNaFila,
  ListarFila,
} from './application/use-cases/fila/fila.js';
import { FilaView } from './application/use-cases/fila/fila-view.js';
import { GerarRelatorio } from './application/use-cases/relatorios/relatorios.js';
import { AtualizarServico, CadastrarServico, ListarServicos } from './application/use-cases/servicos/servicos.js';
import type { AgendamentoRepository } from './domain/repositories/agendamento-repository.js';
import type { BarbeiroRepository } from './domain/repositories/barbeiro-repository.js';
import type { FilaRepository } from './domain/repositories/fila-repository.js';
import type { ServicoRepository } from './domain/repositories/servico-repository.js';
import type { UsuarioRepository } from './domain/repositories/usuario-repository.js';

export interface Repositories {
  usuarios: UsuarioRepository;
  barbeiros: BarbeiroRepository;
  servicos: ServicoRepository;
  agendamentos: AgendamentoRepository;
  fila: FilaRepository;
}

export interface Services {
  hasher: PasswordHasher;
  tokens: TokenService;
  clock: Clock;
}

/**
 * Composition root: o único lugar que conhece as implementações concretas
 * e conecta repositórios/serviços aos casos de uso (injeção de dependência manual).
 */
export function buildUseCases(repos: Repositories, services: Services) {
  const { usuarios, barbeiros, servicos, agendamentos, fila } = repos;
  const { hasher, tokens, clock } = services;

  const disponibilidade = new DisponibilidadeBarbeiro(agendamentos, clock);
  const filaView = new FilaView(servicos, barbeiros, usuarios);

  return {
    auth: {
      registrarCliente: new RegistrarCliente(usuarios, hasher, tokens),
      autenticar: new Autenticar(usuarios, hasher, tokens),
      obterUsuarioAtual: new ObterUsuarioAtual(usuarios, barbeiros),
    },
    servicos: {
      cadastrar: new CadastrarServico(servicos),
      atualizar: new AtualizarServico(servicos),
      listar: new ListarServicos(servicos),
    },
    barbeiros: {
      cadastrar: new CadastrarBarbeiro(usuarios, barbeiros, hasher),
      atualizar: new AtualizarBarbeiro(barbeiros),
      listar: new ListarBarbeiros(barbeiros),
      definirHorarios: new DefinirHorariosTrabalho(barbeiros),
    },
    agendamentos: {
      consultarHorarios: new ConsultarHorariosDisponiveis(barbeiros, servicos, disponibilidade),
      agendar: new AgendarHorario(agendamentos, barbeiros, servicos, usuarios, disponibilidade),
      cancelar: new CancelarAgendamento(agendamentos),
      concluir: new ConcluirAtendimento(agendamentos, barbeiros),
      listar: new ListarAgendamentos(agendamentos, barbeiros, servicos, usuarios),
    },
    fila: {
      entrar: new EntrarNaFila(fila, servicos, usuarios, filaView),
      listar: new ListarFila(fila, filaView),
      minhaPosicao: new ConsultarPosicaoNaFila(fila, filaView),
      chamarProximo: new ChamarProximo(fila, barbeiros, filaView),
      concluir: new ConcluirAtendimentoDaFila(fila, barbeiros),
      desistir: new DesistirDaFila(fila),
    },
    relatorios: {
      gerar: new GerarRelatorio(agendamentos, barbeiros),
    },
  };
}

export type UseCases = ReturnType<typeof buildUseCases>;
