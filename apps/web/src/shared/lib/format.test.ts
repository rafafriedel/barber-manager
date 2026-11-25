import { describe, expect, it } from 'vitest';
import { centavosParaReais, formatarData, formatarEspera, reaisParaCentavos } from './format';

describe('format', () => {
  it('formata datas ISO sem deslocamento de fuso', () => {
    expect(formatarData('2030-01-07')).toBe('07/01/2030');
  });

  it('converte reais digitados em centavos e vice-versa', () => {
    expect(reaisParaCentavos('45,50')).toBe(4550);
    expect(reaisParaCentavos('1.234,56')).toBe(123456);
    expect(reaisParaCentavos('abc')).toBeNaN();
    expect(centavosParaReais(4550)).toBe('45,50');
  });

  it('descreve a espera estimada', () => {
    expect(formatarEspera(0)).toBe('sem espera');
    expect(formatarEspera(45)).toBe('45 min');
    expect(formatarEspera(75)).toBe('1h15');
    expect(formatarEspera(null)).toBe('—');
  });
});
