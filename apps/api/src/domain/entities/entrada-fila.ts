import { StatusFila } from '../enums.js';
import { BusinessRuleError } from '../errors/domain-errors.js';

export interface EntradaFilaProps {
  id: number;
  clienteId: number;
  servicoId: number;
  barbeiroId: number | null;
  horaChegada: Date;
  status: StatusFila;
}

export interface NovaEntradaFila {
  clienteId: number;
  servicoId: number;
}

export class EntradaFila {
  private _status: StatusFila;
  private _barbeiroId: number | null;
  private readonly _statusPersistido: StatusFila;

  constructor(private readonly props: EntradaFilaProps) {
    this._status = props.status;
    this._barbeiroId = props.barbeiroId;
    this._statusPersistido = props.status;
  }

  get id() { return this.props.id; }
  get clienteId() { return this.props.clienteId; }
  get servicoId() { return this.props.servicoId; }
  get horaChegada() { return this.props.horaChegada; }
  get barbeiroId() { return this._barbeiroId; }
  get status() { return this._status; }
  get statusPersistido() { return this._statusPersistido; }

  chamar(barbeiroId: number): void {
    this.exigirStatus(['AGUARDANDO'], 'chamado');
    this._status = StatusFila.EM_ATENDIMENTO;
    this._barbeiroId = barbeiroId;
  }

  concluir(): void {
    this.exigirStatus(['EM_ATENDIMENTO'], 'concluído');
    this._status = StatusFila.ATENDIDO;
  }

  desistir(): void {
    this.exigirStatus(['AGUARDANDO', 'EM_ATENDIMENTO'], 'marcado como desistência');
    this._status = StatusFila.DESISTIU;
  }

  toJSON(): EntradaFilaProps {
    return { ...this.props, status: this._status, barbeiroId: this._barbeiroId };
  }

  private exigirStatus(permitidos: readonly StatusFila[], acao: string): void {
    if (!permitidos.includes(this._status)) {
      throw new BusinessRuleError(`Uma entrada da fila com status ${this._status} não pode ser ${acao}.`);
    }
  }
}
