import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { setUnauthorizedListener, tokenStorage } from '../../shared/api/http';
import type { Sessao, Usuario } from '../../shared/api/types';
import { authApi } from './api';

interface AuthContextValue {
  usuario: Usuario | null;
  /** true enquanto o token salvo é validado na abertura do app. */
  carregando: boolean;
  entrar: (email: string, senha: string) => Promise<Usuario>;
  registrar: (dados: { nome: string; email: string; senha: string; telefone: string }) => Promise<Usuario>;
  sair: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [usuario, setUsuario] = useState<Usuario | null>(null);
  const [carregando, setCarregando] = useState(() => tokenStorage.get() !== null);

  const sair = useCallback(() => {
    tokenStorage.clear();
    setUsuario(null);
    queryClient.clear();
  }, [queryClient]);

  useEffect(() => {
    setUnauthorizedListener(sair);
  }, [sair]);

  useEffect(() => {
    if (!tokenStorage.get()) return;
    authApi
      .me()
      .then(setUsuario)
      .catch(() => tokenStorage.clear())
      .finally(() => setCarregando(false));
  }, []);

  const iniciarSessao = useCallback(
    async ({ token, usuario: u }: Sessao) => {
      tokenStorage.set(token);
      // Para barbeiros, /me traz também o barbeiroId.
      const completo = u.perfil === 'BARBEIRO' ? await authApi.me() : u;
      setUsuario(completo);
      return completo;
    },
    [],
  );

  const value = useMemo<AuthContextValue>(
    () => ({
      usuario,
      carregando,
      entrar: async (email, senha) => iniciarSessao(await authApi.login(email, senha)),
      registrar: async (dados) => iniciarSessao(await authApi.registrar(dados)),
      sair,
    }),
    [usuario, carregando, iniciarSessao, sair],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth deve ser usado dentro de <AuthProvider>.');
  return ctx;
}

/** Usuário logado garantido (use apenas dentro de rotas protegidas). */
export function useUsuario(): Usuario {
  const { usuario } = useAuth();
  if (!usuario) throw new Error('Usuário não autenticado.');
  return usuario;
}
