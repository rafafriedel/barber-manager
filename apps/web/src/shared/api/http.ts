const BASE_URL = (import.meta.env.VITE_API_URL ?? 'http://localhost:3333').replace(/\/$/, '');
const TOKEN_KEY = 'barber-manager:token';

export const tokenStorage = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly details?: Array<{ campo: string; mensagem: string }>,
  ) {
    super(message);
  }
}

let onUnauthorized: () => void = () => {};

/** Permite à camada de autenticação reagir a tokens expirados sem acoplar o cliente HTTP a ela. */
export function setUnauthorizedListener(listener: () => void) {
  onUnauthorized = listener;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  query?: Record<string, string | number | undefined>;
  /** Não dispara o logout automático em 401 (ex.: tentativa de login). */
  skipAuthRedirect?: boolean;
}

export async function http<T>(
  path: string,
  { method = 'GET', body, query, skipAuthRedirect }: RequestOptions = {},
): Promise<T> {
  const url = new URL(BASE_URL + path);
  for (const [chave, valor] of Object.entries(query ?? {})) {
    if (valor !== undefined && valor !== '') url.searchParams.set(chave, String(valor));
  }

  const token = tokenStorage.get();
  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: {
        ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor. Tente novamente.', 0);
  }

  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !skipAuthRedirect) onUnauthorized();
    throw new ApiError(data?.error?.message ?? 'Erro inesperado.', response.status, data?.error?.details);
  }
  return data as T;
}

/** Mensagem amigável para exibir ao usuário, incluindo erros por campo. */
export function mensagemDeErro(error: unknown): string {
  if (error instanceof ApiError) {
    const campos = error.details?.map((d) => `${d.campo}: ${d.mensagem}`).join(' · ');
    return campos ? `${error.message} ${campos}` : error.message;
  }
  return 'Erro inesperado.';
}
