import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../features/auth/AuthContext';
import type { Perfil } from '../shared/api/types';
import { Loading } from '../shared/ui';
import { rotaInicial } from './routes';

/** Exige sessão; opcionalmente restringe a determinados perfis (a autorização real continua na API). */
export function ProtectedRoute({ perfis }: { perfis?: Perfil[] }) {
  const { usuario, carregando } = useAuth();
  const location = useLocation();

  if (carregando) return <Loading />;
  if (!usuario) return <Navigate to="/login" replace state={{ de: location.pathname }} />;
  if (perfis && !perfis.includes(usuario.perfil)) return <Navigate to={rotaInicial(usuario.perfil)} replace />;
  return <Outlet />;
}
