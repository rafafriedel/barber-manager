import type { EntradaFila, NovaEntradaFila } from '../entities/entrada-fila.js';

export interface FilaRepository {
  criar(nova: NovaEntradaFila): Promise<EntradaFila>;
  buscarPorId(id: number): Promise<EntradaFila | null>;
  /** Entradas AGUARDANDO e EM_ATENDIMENTO, da mais antiga para a mais recente. */
  listarAtivas(): Promise<EntradaFila[]>;
  buscarAtivaDoCliente(clienteId: number): Promise<EntradaFila | null>;
  /** Persiste a mudança de status (com concorrência otimista sobre `statusPersistido`). */
  salvar(entrada: EntradaFila): Promise<void>;
}
