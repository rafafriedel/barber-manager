import type { Ator } from '../../../domain/entities/usuario.js';
import { Perfil } from '../../../domain/enums.js';
import { ValidationError } from '../../../domain/errors/domain-errors.js';
import type { AgendamentoRepository } from '../../../domain/repositories/agendamento-repository.js';
import type { BarbeiroRepository } from '../../../domain/repositories/barbeiro-repository.js';
import { calcularOcupacao, type OcupacaoBarbeiro } from '../../../domain/services/ocupacao.js';
import { listarDatas } from '../../../domain/time.js';
import { exigirPerfil } from '../../authorization.js';
import type { UseCase } from '../../use-case.js';

const MAXIMO_DIAS = 366;

export interface RelatorioGerencial {
  periodo: { de: string; ate: string };
  totais: { agendamentos: number; atendimentosRealizados: number; cancelamentos: number };
  porBarbeiro: OcupacaoBarbeiro[];
}

export interface GerarRelatorioInput {
  ator: Ator;
  de: string;
  ate: string;
}

/** Caso de uso "Gerar Relatórios": atendimentos realizados, cancelamentos e ocupação por barbeiro. */
export class GerarRelatorio implements UseCase<GerarRelatorioInput, RelatorioGerencial> {
  constructor(
    private readonly agendamentos: AgendamentoRepository,
    private readonly barbeiros: BarbeiroRepository,
  ) {}

  async execute({ ator, de, ate }: GerarRelatorioInput): Promise<RelatorioGerencial> {
    exigirPerfil(ator, Perfil.ADMINISTRADOR);
    if (de > ate) throw new ValidationError('A data inicial deve ser anterior ou igual à final.');
    if (listarDatas(de, ate).length > MAXIMO_DIAS) throw new ValidationError('O período máximo é de 366 dias.');

    const [agendamentos, barbeiros] = await Promise.all([
      this.agendamentos.listar({ de, ate }),
      this.barbeiros.listar(),
    ]);
    const porBarbeiro = barbeiros.map((b) => calcularOcupacao(b, agendamentos, de, ate));

    return {
      periodo: { de, ate },
      totais: {
        agendamentos: agendamentos.length,
        atendimentosRealizados: agendamentos.filter((a) => a.status === 'CONCLUIDO').length,
        cancelamentos: agendamentos.filter((a) => a.status === 'CANCELADO').length,
      },
      porBarbeiro,
    };
  }
}
