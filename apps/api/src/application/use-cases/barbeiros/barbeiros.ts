import type { AtualizacaoBarbeiro, BarbeiroRepository } from '../../../domain/repositories/barbeiro-repository.js';
import type { Barbeiro, HorarioTrabalho } from '../../../domain/entities/barbeiro.js';
import type { Ator } from '../../../domain/entities/usuario.js';
import { Perfil } from '../../../domain/enums.js';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../../domain/errors/domain-errors.js';
import type { UsuarioRepository } from '../../../domain/repositories/usuario-repository.js';
import { exigirPerfil } from '../../authorization.js';
import type { PasswordHasher } from '../../ports/ports.js';
import type { UseCase } from '../../use-case.js';

export interface CadastrarBarbeiroInput {
  ator: Ator;
  nome: string;
  email: string;
  senha: string;
  telefone: string;
  especialidade: string;
  comissaoPercentual: number;
}

export class CadastrarBarbeiro implements UseCase<CadastrarBarbeiroInput, Barbeiro> {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly barbeiros: BarbeiroRepository,
    private readonly hasher: PasswordHasher,
  ) {}

  async execute({ ator, ...dados }: CadastrarBarbeiroInput): Promise<Barbeiro> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR);
    const email = dados.email.trim().toLowerCase();
    if (await this.usuarios.buscarPorEmail(email)) {
      throw new ConflictError('Já existe um usuário cadastrado com este e-mail.');
    }
    return this.barbeiros.criar(
      {
        nome: dados.nome.trim(),
        email,
        telefone: dados.telefone.trim(),
        senhaHash: await this.hasher.hash(dados.senha),
        perfil: Perfil.BARBEIRO,
      },
      { especialidade: dados.especialidade.trim(), comissaoPercentual: dados.comissaoPercentual },
    );
  }
}

export class ListarBarbeiros implements UseCase<{ ator: Ator }, Barbeiro[]> {
  constructor(private readonly barbeiros: BarbeiroRepository) {}

  async execute({ ator }: { ator: Ator }): Promise<Barbeiro[]> {
    return this.barbeiros.listar({ apenasAtivos: ator.perfil !== Perfil.ADMINISTRADOR });
  }
}

export class AtualizarBarbeiro
  implements UseCase<{ ator: Ator; id: number; dados: AtualizacaoBarbeiro }, Barbeiro>
{
  constructor(private readonly barbeiros: BarbeiroRepository) {}

  async execute({ ator, id, dados }: { ator: Ator; id: number; dados: AtualizacaoBarbeiro }): Promise<Barbeiro> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR);
    if (!(await this.barbeiros.buscarPorId(id))) throw new NotFoundError('Barbeiro');
    return this.barbeiros.atualizar(id, dados);
  }
}

export interface DefinirHorariosInput {
  ator: Ator;
  barbeiroId: number;
  horarios: HorarioTrabalho[];
}

/** Caso de uso "Registrar Horário de Trabalho": substitui a grade semanal do barbeiro. */
export class DefinirHorariosTrabalho implements UseCase<DefinirHorariosInput, Barbeiro> {
  constructor(private readonly barbeiros: BarbeiroRepository) {}

  async execute({ ator, barbeiroId, horarios }: DefinirHorariosInput): Promise<Barbeiro> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR, Perfil.BARBEIRO);
    const barbeiro = await this.barbeiros.buscarPorId(barbeiroId);
    if (!barbeiro) throw new NotFoundError('Barbeiro');
    if (ator.perfil === Perfil.BARBEIRO && barbeiro.usuarioId !== ator.id) throw new ForbiddenError();

    this.validar(horarios);
    return this.barbeiros.substituirHorarios(barbeiroId, horarios);
  }

  private validar(horarios: readonly HorarioTrabalho[]): void {
    for (const h of horarios) {
      if (h.diaSemana < 0 || h.diaSemana > 6) throw new ValidationError('Dia da semana inválido.');
      if (h.inicioMin < 0 || h.fimMin > 24 * 60 || h.inicioMin >= h.fimMin) {
        throw new ValidationError('O horário de início deve ser anterior ao de término.');
      }
    }
    const ordenados = [...horarios].sort((a, b) => a.diaSemana - b.diaSemana || a.inicioMin - b.inicioMin);
    for (let i = 1; i < ordenados.length; i++) {
      const anterior = ordenados[i - 1]!;
      const atual = ordenados[i]!;
      if (anterior.diaSemana === atual.diaSemana && atual.inicioMin < anterior.fimMin) {
        throw new ValidationError('Existem horários sobrepostos no mesmo dia.');
      }
    }
  }
}
