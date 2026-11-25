import jwt, { type SignOptions } from 'jsonwebtoken';
import type { TokenPayload, TokenService } from '../../application/ports/ports.js';
import { Perfil } from '../../domain/enums.js';

export class JwtTokenService implements TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string,
  ) {}

  sign(payload: TokenPayload): string {
    const options: SignOptions = { expiresIn: this.expiresIn as SignOptions['expiresIn'], algorithm: 'HS256' };
    return jwt.sign({ perfil: payload.perfil }, this.secret, { ...options, subject: String(payload.sub) });
  }

  verify(token: string): TokenPayload | null {
    try {
      const decoded = jwt.verify(token, this.secret, { algorithms: ['HS256'] });
      if (typeof decoded === 'string') return null;
      const sub = Number(decoded.sub);
      const perfil = decoded['perfil'] as Perfil;
      if (!Number.isInteger(sub) || !Object.values(Perfil).includes(perfil)) return null;
      return { sub, perfil };
    } catch {
      return null;
    }
  }
}
