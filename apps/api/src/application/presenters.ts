import type { Usuario } from '../domain/entities/usuario.js';

export type UsuarioPublico = Omit<Usuario, 'senhaHash'>;

export function paraUsuarioPublico({ senhaHash: _senhaHash, ...resto }: Usuario): UsuarioPublico {
  return resto;
}
