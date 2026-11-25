import type { Perfil } from '../shared/api/types';

export interface ItemMenu {
  to: string;
  rotulo: string;
  perfis: Perfil[];
}

/** Fonte única das rotas autenticadas: alimenta o menu e as guardas de acesso. */
export const ROTAS: ItemMenu[] = [
  { to: '/agendar', rotulo: 'Agendar horário', perfis: ['CLIENTE'] },
  { to: '/meus-agendamentos', rotulo: 'Meus agendamentos', perfis: ['CLIENTE'] },
  { to: '/agenda', rotulo: 'Agenda', perfis: ['BARBEIRO', 'ADMINISTRADOR'] },
  { to: '/fila', rotulo: 'Fila de espera', perfis: ['CLIENTE', 'BARBEIRO', 'ADMINISTRADOR'] },
  { to: '/meus-horarios', rotulo: 'Meus horários', perfis: ['BARBEIRO'] },
  { to: '/relatorios', rotulo: 'Relatórios', perfis: ['ADMINISTRADOR'] },
  { to: '/servicos', rotulo: 'Serviços', perfis: ['ADMINISTRADOR'] },
  { to: '/barbeiros', rotulo: 'Barbeiros', perfis: ['ADMINISTRADOR'] },
];

export const rotaInicial = (perfil: Perfil): string => ROTAS.find((r) => r.perfis.includes(perfil))!.to;
