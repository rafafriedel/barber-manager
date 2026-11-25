import type { ReactNode } from 'react';

export function AuthShell({ children }: { children: ReactNode }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-zinc-900 px-4 py-10">
      <div className="w-full max-w-sm space-y-6">
        <div className="text-center text-white">
          <div className="text-4xl" aria-hidden>
            💈
          </div>
          <h1 className="mt-2 text-2xl font-bold">BarberManager</h1>
          <p className="text-sm text-zinc-400">Gestão de agenda e fila para barbearias</p>
        </div>
        {children}
      </div>
    </main>
  );
}
