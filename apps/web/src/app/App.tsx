import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from '../features/auth/AuthContext';
import { LoginPage } from '../features/auth/LoginPage';
import { RegisterPage } from '../features/auth/RegisterPage';
import { AgendaPage } from '../features/agendamentos/AgendaPage';
import { NovoAgendamentoPage } from '../features/agendamentos/NovoAgendamentoPage';
import { BarbeirosPage } from '../features/barbeiros/BarbeirosPage';
import { MeusHorariosPage } from '../features/barbeiros/MeusHorariosPage';
import { FilaPage } from '../features/fila/FilaPage';
import { RelatoriosPage } from '../features/relatorios/RelatoriosPage';
import { ServicosPage } from '../features/servicos/ServicosPage';
import { ApiError } from '../shared/api/http';
import { Loading } from '../shared/ui';
import { AppLayout } from './AppLayout';
import { ProtectedRoute } from './ProtectedRoute';
import { rotaInicial } from './routes';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15_000,
      refetchOnWindowFocus: false,
      // Erros 4xx são definitivos; só vale repetir falhas de rede/servidor.
      retry: (tentativas, erro) => !(erro instanceof ApiError && erro.status >= 400 && erro.status < 500) && tentativas < 2,
    },
  },
});

function Inicio() {
  const { usuario, carregando } = useAuth();
  if (carregando) return <Loading />;
  return <Navigate to={usuario ? rotaInicial(usuario.perfil) : '/login'} replace />;
}

export function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/cadastro" element={<RegisterPage />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route index element={<Inicio />} />
                <Route path="fila" element={<FilaPage />} />

                <Route element={<ProtectedRoute perfis={['CLIENTE']} />}>
                  <Route path="agendar" element={<NovoAgendamentoPage />} />
                  <Route path="meus-agendamentos" element={<AgendaPage />} />
                </Route>

                <Route element={<ProtectedRoute perfis={['BARBEIRO', 'ADMINISTRADOR']} />}>
                  <Route path="agenda" element={<AgendaPage />} />
                </Route>

                <Route element={<ProtectedRoute perfis={['BARBEIRO']} />}>
                  <Route path="meus-horarios" element={<MeusHorariosPage />} />
                </Route>

                <Route element={<ProtectedRoute perfis={['ADMINISTRADOR']} />}>
                  <Route path="relatorios" element={<RelatoriosPage />} />
                  <Route path="servicos" element={<ServicosPage />} />
                  <Route path="barbeiros" element={<BarbeirosPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<Inicio />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </QueryClientProvider>
  );
}
