import type { Barbeiro, DadosBarbeiro, HorarioTrabalho } from '../entities/barbeiro.js';
import type { NovoUsuario } from '../entities/usuario.js';

export interface AtualizacaoBarbeiro {
  nome?: string;
  telefone?: string;
  ativo?: boolean;
  especialidade?: string;
  comissaoPercentual?: number;
}

export interface BarbeiroRepository {
  /** Cria o usuário e o perfil de barbeiro de forma atômica. */
  criar(usuario: NovoUsuario, dados: DadosBarbeiro): Promise<Barbeiro>;
  buscarPorId(id: number): Promise<Barbeiro | null>;
  buscarPorUsuarioId(usuarioId: number): Promise<Barbeiro | null>;
  listar(opcoes?: { apenasAtivos?: boolean }): Promise<Barbeiro[]>;
  atualizar(id: number, dados: AtualizacaoBarbeiro): Promise<Barbeiro>;
  substituirHorarios(id: number, horarios: HorarioTrabalho[]): Promise<Barbeiro>;
}
