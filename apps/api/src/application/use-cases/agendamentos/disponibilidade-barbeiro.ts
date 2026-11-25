import type { Barbeiro } from '../../../domain/entities/barbeiro.js';
import { gerarHorariosDisponiveis } from '../../../domain/services/disponibilidade.js';
import { diaDaSemana } from '../../../domain/time.js';
import type { AgendamentoRepository } from '../../../domain/repositories/agendamento-repository.js';
import type { Clock } from '../../ports/ports.js';

/** Serviço de aplicação que cruza grade do barbeiro, agenda existente e relógio. */
export class DisponibilidadeBarbeiro {
  constructor(
    private readonly agendamentos: AgendamentoRepository,
    private readonly clock: Clock,
  ) {}

  /** Minutos de início livres para o serviço de `duracaoMin` naquela data. */
  async horariosLivres(barbeiro: Barbeiro, data: string, duracaoMin: number): Promise<number[]> {
    const hoje = this.clock.hoje();
    if (data < hoje) return [];

    const janelas = barbeiro.horarios.filter((h) => h.diaSemana === diaDaSemana(data));
    if (janelas.length === 0) return [];

    const ocupados = await this.agendamentos.listarAtivosDoBarbeiro(barbeiro.id, data);
    return gerarHorariosDisponiveis({
      janelas,
      ocupados,
      duracaoMin,
      inicioMinimoMin: data === hoje ? this.clock.minutoAtual() : 0,
    });
  }
}
