import type { Agendamento, NovoAgendamento } from '../entities/agendamento.js';
import type { StatusAgendamento } from '../enums.js';

export interface FiltroAgendamentos {
  clienteId?: number;
  barbeiroId?: number;
  /** YYYY-MM-DD */
  data?: string;
  /** Intervalo inclusivo de datas (YYYY-MM-DD). */
  de?: string;
  ate?: string;
  status?: StatusAgendamento;
}

export interface AgendamentoRepository {
  /**
   * Insere o agendamento somente se o intervalo continuar livre, de forma atômica
   * (evita double-booking sob concorrência). Lança HorarioIndisponivelError se houver conflito.
   */
  criarSemConflito(novo: NovoAgendamento): Promise<Agendamento>;
  buscarPorId(id: number): Promise<Agendamento | null>;
  /** Ordenado por data e horário de início. */
  listar(filtro: FiltroAgendamentos): Promise<Agendamento[]>;
  listarAtivosDoBarbeiro(barbeiroId: number, data: string): Promise<Agendamento[]>;
  /** Persiste a mudança de status (com concorrência otimista sobre `statusPersistido`). */
  salvar(agendamento: Agendamento): Promise<void>;
}
