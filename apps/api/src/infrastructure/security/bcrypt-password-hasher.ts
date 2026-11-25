import bcrypt from 'bcryptjs';
import type { PasswordHasher } from '../../application/ports/ports.js';

export class BcryptPasswordHasher implements PasswordHasher {
  constructor(private readonly rounds = 10) {}

  hash(senha: string): Promise<string> {
    return bcrypt.hash(senha, this.rounds);
  }

  compare(senha: string, hash: string): Promise<boolean> {
    return bcrypt.compare(senha, hash);
  }
}
