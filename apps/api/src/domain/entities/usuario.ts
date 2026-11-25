import type { Perfil } from '../enums.js';

export interface Usuario {
  id: number;
  nome: string;
  email: string;
  senhaHash: string;
  telefone: string;
  perfil: Perfil;
  ativo: boolean;
}

export type NovoUsuario = Omit<Usuario, 'id' | 'ativo'>;

/** Quem está executando uma ação; vem do token e alimenta as regras de autorização dos casos de uso. */
export interface Ator {
  id: number;
  perfil: Perfil;
}
