import type { Usuario } from '../../../domain/entities/usuario.js';
import { Perfil } from '../../../domain/enums.js';
import { ConflictError, NotFoundError, UnauthenticatedError } from '../../../domain/errors/domain-errors.js';
import type { BarbeiroRepository } from '../../../domain/repositories/barbeiro-repository.js';
import type { UsuarioRepository } from '../../../domain/repositories/usuario-repository.js';
import type { PasswordHasher, TokenService } from '../../ports/ports.js';
import { paraUsuarioPublico, type UsuarioPublico } from '../../presenters.js';
import type { UseCase } from '../../use-case.js';

export interface SessaoAutenticada {
  usuario: UsuarioPublico;
  token: string;
}

export interface RegistrarClienteInput {
  nome: string;
  email: string;
  senha: string;
  telefone: string;
}

/** Caso de uso "Cadastrar-se": autoatendimento de clientes (perfil sempre CLIENTE). */
export class RegistrarCliente implements UseCase<RegistrarClienteInput, SessaoAutenticada> {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute(input: RegistrarClienteInput): Promise<SessaoAutenticada> {
    const email = input.email.trim().toLowerCase();
    if (await this.usuarios.buscarPorEmail(email)) {
      throw new ConflictError('Já existe um usuário cadastrado com este e-mail.');
    }
    const usuario = await this.usuarios.criar({
      nome: input.nome.trim(),
      email,
      telefone: input.telefone.trim(),
      senhaHash: await this.hasher.hash(input.senha),
      perfil: Perfil.CLIENTE,
    });
    return { usuario: paraUsuarioPublico(usuario), token: this.tokens.sign({ sub: usuario.id, perfil: usuario.perfil }) };
  }
}

export interface AutenticarInput {
  email: string;
  senha: string;
}

/** Caso de uso "Fazer Login". */
export class Autenticar implements UseCase<AutenticarInput, SessaoAutenticada> {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly hasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  async execute({ email, senha }: AutenticarInput): Promise<SessaoAutenticada> {
    const usuario = await this.usuarios.buscarPorEmail(email.trim().toLowerCase());
    // Mensagem única para não revelar se o e-mail existe.
    if (!usuario || !usuario.ativo || !(await this.hasher.compare(senha, usuario.senhaHash))) {
      throw new UnauthenticatedError('E-mail ou senha inválidos.');
    }
    return { usuario: paraUsuarioPublico(usuario), token: this.tokens.sign({ sub: usuario.id, perfil: usuario.perfil }) };
  }
}

export interface UsuarioAtual extends UsuarioPublico {
  barbeiroId?: number;
}

export class ObterUsuarioAtual implements UseCase<{ id: number }, UsuarioAtual> {
  constructor(
    private readonly usuarios: UsuarioRepository,
    private readonly barbeiros: BarbeiroRepository,
  ) {}

  async execute({ id }: { id: number }): Promise<UsuarioAtual> {
    const usuario: Usuario | null = await this.usuarios.buscarPorId(id);
    if (!usuario || !usuario.ativo) throw new NotFoundError('Usuário');
    const publico = paraUsuarioPublico(usuario);
    if (usuario.perfil !== Perfil.BARBEIRO) return publico;
    const barbeiro = await this.barbeiros.buscarPorUsuarioId(usuario.id);
    return { ...publico, barbeiroId: barbeiro?.id };
  }
}
