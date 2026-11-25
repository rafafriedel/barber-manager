import { http } from '../../shared/api/http';
import type { Sessao, Usuario } from '../../shared/api/types';

export const authApi = {
  login: (email: string, senha: string) =>
    http<Sessao>('/auth/login', { method: 'POST', body: { email, senha }, skipAuthRedirect: true }),
  registrar: (dados: { nome: string; email: string; senha: string; telefone: string }) =>
    http<Sessao>('/auth/registrar', { method: 'POST', body: dados, skipAuthRedirect: true }),
  me: () => http<Usuario>('/auth/me'),
};
