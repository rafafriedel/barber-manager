import { StatusAgendamento } from '../enums.js';
import { BusinessRuleError } from '../errors/domain-errors.js';

/** Contrato do diagrama de classes (IAgendavel). */
export interface IAgendavel {
  verificarDisponibilidade(outros: readonly Agendamento[]): boolean;
  confirmar(): void;
}

export interface AgendamentoProps {
  id: number;
  clienteId: number;
  barbeiroId: number;
  servicoId: number;
  /** YYYY-MM-DD no fuso da barbearia */
  data: string;
  inicioMin: number;
  fimMin: number;
  precoCentavos: number;
  status: StatusAgendamento;
}

export type NovoAgendamento = Omit<AgendamentoProps, 'id' | 'status'>;

const TRANSICOES: Record<StatusAgendamento, readonly StatusAgendamento[]> = {
  PENDENTE: ['CONFIRMADO', 'CANCELADO'],
  CONFIRMADO: ['CONCLUIDO', 'CANCELADO'],
  CONCLUIDO: [],
  CANCELADO: [],
};

const STATUS_QUE_OCUPAM_HORARIO: readonly StatusAgendamento[] = ['PENDENTE', 'CONFIRMADO'];

export class Agendamento implements IAgendavel {
  private _status: StatusAgendamento;
  private readonly _statusPersistido: StatusAgendamento;

  constructor(private readonly props: AgendamentoProps) {
    this._status = props.status;
    this._statusPersistido = props.status;
  }

  get id() { return this.props.id; }
  get clienteId() { return this.props.clienteId; }
  get barbeiroId() { return this.props.barbeiroId; }
  get servicoId() { return this.props.servicoId; }
  get data() { return this.props.data; }
  get inicioMin() { return this.props.inicioMin; }
  get fimMin() { return this.props.fimMin; }
  get precoCentavos() { return this.props.precoCentavos; }
  get status() { return this._status; }
  /** Status lido do banco; usado pelo repositório para concorrência otimista. */
  get statusPersistido() { return this._statusPersistido; }

  get ocupaHorario(): boolean {
    return STATUS_QUE_OCUPAM_HORARIO.includes(this._status);
  }

  verificarDisponibilidade(outros: readonly Agendamento[]): boolean {
    return !outros.some(
      (o) =>
        o.id !== this.id &&
        o.ocupaHorario &&
        o.barbeiroId === this.barbeiroId &&
        o.data === this.data &&
        o.inicioMin < this.fimMin &&
        o.fimMin > this.inicioMin,
    );
  }

  confirmar(): void {
    this.transitarPara('CONFIRMADO');
  }

  cancelar(): void {
    this.transitarPara('CANCELADO');
  }

  concluir(): void {
    this.transitarPara('CONCLUIDO');
  }

  toJSON(): AgendamentoProps {
    return { ...this.props, status: this._status };
  }

  private transitarPara(destino: StatusAgendamento): void {
    if (!TRANSICOES[this._status].includes(destino)) {
      throw new BusinessRuleError(
        `Não é possível alterar um agendamento de ${this._status} para ${destino}.`,
      );
    }
    this._status = destino;
  }
}
