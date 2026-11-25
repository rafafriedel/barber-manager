import { NavLink, Outlet } from 'react-router-dom';
import { useAuth, useUsuario } from '../features/auth/AuthContext';
import { Button } from '../shared/ui';
import { ROTAS } from './routes';

const ROTULO_PERFIL = { CLIENTE: 'Cliente', BARBEIRO: 'Barbeiro', ADMINISTRADOR: 'Administrador' } as const;

export function AppLayout() {
  const usuario = useUsuario();
  const { sair } = useAuth();
  const menu = ROTAS.filter((r) => r.perfis.includes(usuario.perfil));

  return (
    <div className="min-h-screen">
      <header className="bg-zinc-900 text-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2 font-bold">
            <span aria-hidden>💈</span> BarberManager
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-zinc-300">
              {usuario.nome} · {ROTULO_PERFIL[usuario.perfil]}
            </span>
            <Button variant="secondary" onClick={sair}>Sair</Button>
          </div>
        </div>
        <nav aria-label="Principal" className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-4">
          {menu.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                `whitespace-nowrap border-b-2 px-3 py-2 text-sm transition ${
                  isActive ? 'border-amber-500 text-white' : 'border-transparent text-zinc-400 hover:text-white'
                }`
              }
            >
              {item.rotulo}
            </NavLink>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  );
}
