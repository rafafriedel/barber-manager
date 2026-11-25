import type { Ator } from '../domain/entities/usuario.js';
import type { Perfil } from '../domain/enums.js';
import { ForbiddenError } from '../domain/errors/domain-errors.js';

export function exigirPerfil(ator: Ator, ...permitidos: Perfil[]): void {
  if (!permitidos.includes(ator.perfil)) throw new ForbiddenError();
}
