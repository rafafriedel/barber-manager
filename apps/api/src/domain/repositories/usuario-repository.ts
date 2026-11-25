import type { NovoUsuario, Usuario } from '../entities/usuario.js';

export interface UsuarioRepository {
  criar(novo: NovoUsuario): Promise<Usuario>;
  buscarPorId(id: number): Promise<Usuario | null>;
  buscarPorEmail(email: string): Promise<Usuario | null>;
  listarPorIds(ids: number[]): Promise<Usuario[]>;
}
