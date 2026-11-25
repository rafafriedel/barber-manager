import type { NextFunction, Request, Response } from 'express';
import type { TokenService } from '../../../application/ports/ports.js';
import type { Ator } from '../../../domain/entities/usuario.js';
import { Perfil } from '../../../domain/enums.js';
import { ForbiddenError, UnauthenticatedError } from '../../../domain/errors/domain-errors.js';

declare module 'express-serve-static-core' {
  interface Request {
    ator?: Ator;
  }
}

export function authenticate(tokens: TokenService) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const header = req.headers.authorization;
    const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
    const payload = token ? tokens.verify(token) : null;
    if (!payload) throw new UnauthenticatedError('Sessão inválida ou expirada.');
    req.ator = { id: payload.sub, perfil: payload.perfil };
    next();
  };
}

/** Restrição grossa por perfil na borda HTTP; as regras finas (ex.: "só o próprio recurso") ficam nos casos de uso. */
export function requireRole(...perfis: Perfil[]) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.ator || !perfis.includes(req.ator.perfil)) throw new ForbiddenError();
    next();
  };
}

export function atorDe(req: Request): Ator {
  if (!req.ator) throw new UnauthenticatedError();
  return req.ator;
}
