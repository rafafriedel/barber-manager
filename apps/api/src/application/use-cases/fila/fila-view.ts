import type { EntradaFila } from '../../../domain/entities/entrada-fila.js';
import { StatusFila } from '../../../domain/enums.js';
import type { BarbeiroRepository } from '../../../domain/repositories/barbeiro-repository.js';
import type { ServicoRepository } from '../../../domain/repositories/servico-repository.js';
import type { UsuarioRepository } from '../../../domain/repositories/usuario-repository.js';
import { estimarEsperaMinutos } from '../../../domain/services/fila-espera.js';

export interface EntradaFilaDetalhada {
  id: number;
  nomeCliente: string;
  clienteId: number;
  status: StatusFila;
  horaChegada: string;
  servico: { id: number; nome: string };
  barbeiro: { id: number; nome: string } | null;
  /** Posição entre os que aguardam (1 = próximo); null se já está em atendimento. */
  posicao: number | null;
  esperaEstimadaMin: number | null;
}

/** Monta a visão da fila (posição e espera estimada) a partir das entradas ativas, já em ordem de chegada. */
export class FilaView {
  constructor(
    private readonly servicos: ServicoRepository,
    private readonly barbeiros: BarbeiroRepository,
    private readonly usuarios: UsuarioRepository,
  ) {}

  async montar(ativas: EntradaFila[]): Promise<EntradaFilaDetalhada[]> {
    const [servicos, barbeiros, clientes] = await Promise.all([
      this.servicos.listar(),
      this.barbeiros.listar(),
      this.usuarios.listarPorIds([...new Set(ativas.map((e) => e.clienteId))]),
    ]);
    const nomeCliente = new Map(clientes.map((c) => [c.id, c.nome]));
    const servicoPorId = new Map(servicos.map((s) => [s.id, s]));
    const barbeiroPorId = new Map(barbeiros.map((b) => [b.id, b]));
    const barbeirosAtivos = barbeiros.filter((b) => b.ativo).length;

    const aguardando = ativas.filter((e) => e.status === StatusFila.AGUARDANDO);
    const duracoes = aguardando.map((e) => servicoPorId.get(e.servicoId)?.duracaoMinutos ?? 0);

    return ativas.map((e) => {
      const indice = aguardando.indexOf(e);
      const barbeiro = e.barbeiroId ? barbeiroPorId.get(e.barbeiroId) : undefined;
      return {
        id: e.id,
        nomeCliente: nomeCliente.get(e.clienteId) ?? '—',
        clienteId: e.clienteId,
        status: e.status,
        horaChegada: e.horaChegada.toISOString(),
        servico: { id: e.servicoId, nome: servicoPorId.get(e.servicoId)?.nome ?? '—' },
        barbeiro: barbeiro ? { id: barbeiro.id, nome: barbeiro.nome } : null,
        posicao: indice >= 0 ? indice + 1 : null,
        esperaEstimadaMin: indice >= 0 ? estimarEsperaMinutos(duracoes.slice(0, indice), barbeirosAtivos) : null,
      };
    });
  }
}
