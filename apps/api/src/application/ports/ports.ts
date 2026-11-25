import type { Perfil } from '../../domain/enums.js';

export interface PasswordHasher {
  hash(senha: string): Promise<string>;
  compare(senha: string, hash: string): Promise<boolean>;
}

export interface TokenPayload {
  sub: number;
  perfil: Perfil;
}

export interface TokenService {
  sign(payload: TokenPayload): string;
  /** Retorna null se o token for inválido ou expirado. */
  verify(token: string): TokenPayload | null;
}

/** Relógio no fuso da barbearia; facilita testes e isola a noção de "hoje". */
export interface Clock {
  agora(): Date;
  /** Data atual na barbearia (YYYY-MM-DD). */
  hoje(): string;
  /** Minutos desde 00:00 na barbearia. */
  minutoAtual(): number;
}
