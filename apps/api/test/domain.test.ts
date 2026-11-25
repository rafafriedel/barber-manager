import { describe, expect, it } from 'vitest';
import { Agendamento } from '../src/domain/entities/agendamento.js';
import { EntradaFila } from '../src/domain/entities/entrada-fila.js';
import { BusinessRuleError } from '../src/domain/errors/domain-errors.js';
import type { Barbeiro } from '../src/domain/entities/barbeiro.js';
import { calcularOcupacao } from '../src/domain/services/ocupacao.js';
import { gerarHorariosDisponiveis } from '../src/domain/services/disponibilidade.js';
import { estimarEsperaMinutos } from '../src/domain/services/fila-espera.js';
import { diaDaSemana } from '../src/domain/time.js';

const agendamento = (status: 'PENDENTE' | 'CONFIRMADO' | 'CONCLUIDO' | 'CANCELADO' = 'PENDENTE') =>
  new Agendamento({
    id: 1, clienteId: 1, barbeiroId: 1, servicoId: 1, data: '2030-01-07',
    inicioMin: 600, fimMin: 630, precoCentavos: 4500, status,
  });

describe('Agendamento', () => {
  it('segue o ciclo PENDENTE → CONFIRMADO → CONCLUIDO', () => {
    const a = agendamento();
    a.confirmar();
    a.concluir();
    expect(a.status).toBe('CONCLUIDO');
  });

  it('não permite concluir sem confirmar nem reabrir cancelados', () => {
    expect(() => agendamento('PENDENTE').concluir()).toThrow(BusinessRuleError);
    expect(() => agendamento('CANCELADO').confirmar()).toThrow(BusinessRuleError);
    expect(() => agendamento('CONCLUIDO').cancelar()).toThrow(BusinessRuleError);
  });

  it('cancelados não ocupam horário', () => {
    const cancelado = agendamento('CANCELADO');
    expect(cancelado.ocupaHorario).toBe(false);
    const novo = new Agendamento({ ...agendamento().toJSON(), id: 2 });
    expect(novo.verificarDisponibilidade([cancelado])).toBe(true);
    expect(novo.verificarDisponibilidade([agendamento('CONFIRMADO')])).toBe(false);
  });
});

describe('gerarHorariosDisponiveis', () => {
  const janelas = [{ inicioMin: 540, fimMin: 660 }]; // 09:00–11:00

  it('oferta horários em passos de 30 min que cabem na janela', () => {
    expect(gerarHorariosDisponiveis({ janelas, ocupados: [], duracaoMin: 60 })).toEqual([540, 570, 600]);
  });

  it('remove horários que colidem com agendamentos existentes', () => {
    const ocupados = [{ inicioMin: 570, fimMin: 600 }];
    expect(gerarHorariosDisponiveis({ janelas, ocupados, duracaoMin: 30 })).toEqual([540, 600, 630]);
  });

  it('respeita o início mínimo (hoje não oferece horários passados)', () => {
    expect(gerarHorariosDisponiveis({ janelas, ocupados: [], duracaoMin: 30, inicioMinimoMin: 600 })).toEqual([600, 630]);
  });
});

describe('regras da fila', () => {
  it('estima espera dividindo a carga pelos barbeiros ativos', () => {
    expect(estimarEsperaMinutos([30, 30, 60], 2)).toBe(60);
    expect(estimarEsperaMinutos([30], 0)).toBe(30);
  });

  it('entrada da fila só avança na ordem AGUARDANDO → EM_ATENDIMENTO → ATENDIDO', () => {
    const e = new EntradaFila({
      id: 1, clienteId: 1, servicoId: 1, barbeiroId: null,
      horaChegada: new Date(), status: 'AGUARDANDO',
    });
    expect(() => e.concluir()).toThrow(BusinessRuleError);
    e.chamar(7);
    e.concluir();
    expect(e.status).toBe('ATENDIDO');
    expect(e.barbeiroId).toBe(7);
    expect(() => e.desistir()).toThrow(BusinessRuleError);
  });

  it('calcula o dia da semana de uma data sem depender do fuso', () => {
    expect(diaDaSemana('2030-01-07')).toBe(1);
  });
});

describe('calcularOcupacao', () => {
  const barbeiro: Barbeiro = {
    id: 1, usuarioId: 1, nome: 'Carlos', email: 'c@x.com', telefone: '1', ativo: true,
    especialidade: 'x', comissaoPercentual: 40,
    horarios: [{ diaSemana: 1, inicioMin: 540, fimMin: 660 }], // segundas, 2h
  };
  const ag = (id: number, status: 'CONFIRMADO' | 'CONCLUIDO' | 'CANCELADO', inicioMin: number) =>
    new Agendamento({ id, clienteId: 1, barbeiroId: 1, servicoId: 1, data: '2030-01-07', inicioMin, fimMin: inicioMin + 30, precoCentavos: 1, status });

  it('conta atendimentos, cancelamentos e a ocupação sobre o expediente do período', () => {
    // 2030-01-07 e 2030-01-14 são segundas: 240 min de expediente
    const r = calcularOcupacao(barbeiro, [ag(1, 'CONCLUIDO', 540), ag(2, 'CONFIRMADO', 570), ag(3, 'CANCELADO', 600)], '2030-01-07', '2030-01-14');
    expect(r).toMatchObject({
      atendimentosRealizados: 1, cancelamentos: 1, minutosAgendados: 60, minutosDisponiveis: 240, ocupacaoPercentual: 25,
    });
  });

  it('retorna 0% quando não há expediente no período', () => {
    expect(calcularOcupacao(barbeiro, [], '2030-01-08', '2030-01-08').ocupacaoPercentual).toBe(0);
  });
});
