import type { Prisma } from '@prisma/client';
import { Agendamento } from '../../domain/entities/agendamento.js';
import type { Barbeiro } from '../../domain/entities/barbeiro.js';
import { EntradaFila } from '../../domain/entities/entrada-fila.js';
import type { Servico } from '../../domain/entities/servico.js';
import type { Usuario } from '../../domain/entities/usuario.js';

type BarbeiroRow = Prisma.BarbeiroGetPayload<{ include: { usuario: true; horarios: true } }>;
export const incluirDadosDoBarbeiro = {
  usuario: true,
  horarios: { orderBy: [{ diaSemana: 'asc' }, { horaInicio: 'asc' }] },
} satisfies Prisma.BarbeiroInclude;

export function paraDataISO(data: Date): string {
  return data.toISOString().slice(0, 10);
}

export function deDataISO(data: string): Date {
  return new Date(`${data}T00:00:00.000Z`);
}

/** Colunas TIME são lidas/escritas como Date em 1970-01-01 (UTC); o domínio usa minutos desde 00:00. */
export function deMinutos(minutos: number): Date {
  return new Date(Date.UTC(1970, 0, 1, 0, minutos));
}

export function paraMinutos(hora: Date): number {
  return hora.getUTCHours() * 60 + hora.getUTCMinutes();
}

/** O banco guarda 1–7 (7 = domingo); o domínio usa 0–6 (0 = domingo), como Date.getDay(). */
export const diaParaBanco = (dia: number): number => (dia === 0 ? 7 : dia);
export const diaDoBanco = (dia: number): number => (dia === 7 ? 0 : dia);

/** Preço/valor: DECIMAL(8,2) no banco, centavos inteiros no domínio. */
export const paraCentavos = (valor: Prisma.Decimal): number => Math.round(valor.toNumber() * 100);
export const deCentavos = (centavos: number): number => centavos / 100;

export function mapUsuario(row: Prisma.UsuarioGetPayload<object>): Usuario {
  return {
    id: row.id,
    nome: row.nome,
    email: row.email,
    senhaHash: row.senhaHash,
    telefone: row.telefone,
    perfil: row.perfil,
    ativo: row.ativo,
  };
}

export function mapBarbeiro(row: BarbeiroRow): Barbeiro {
  return {
    id: row.id,
    usuarioId: row.id,
    nome: row.usuario.nome,
    email: row.usuario.email,
    telefone: row.usuario.telefone,
    ativo: row.usuario.ativo,
    especialidade: row.especialidade,
    comissaoPercentual: row.comissaoPercentual.toNumber(),
    horarios: row.horarios.map((h) => ({
      diaSemana: diaDoBanco(h.diaSemana),
      inicioMin: paraMinutos(h.horaInicio),
      fimMin: paraMinutos(h.horaFim),
    })),
  };
}

export function mapServico(row: Prisma.ServicoGetPayload<object>): Servico {
  return {
    id: row.id,
    nome: row.nome,
    duracaoMinutos: row.duracaoMinutos,
    precoCentavos: paraCentavos(row.preco),
    ativo: row.ativo,
  };
}

export function mapAgendamento(row: Prisma.AgendamentoGetPayload<object>): Agendamento {
  return new Agendamento({
    id: row.id,
    clienteId: row.clienteId,
    barbeiroId: row.barbeiroId,
    servicoId: row.servicoId,
    data: paraDataISO(row.data),
    inicioMin: paraMinutos(row.horaInicio),
    fimMin: paraMinutos(row.horaFim),
    precoCentavos: paraCentavos(row.valor),
    status: row.status,
  });
}

export function mapEntradaFila(row: Prisma.FilaEsperaGetPayload<object>): EntradaFila {
  return new EntradaFila({
    id: row.id,
    clienteId: row.clienteId,
    servicoId: row.servicoId,
    barbeiroId: row.barbeiroId,
    horaChegada: row.horaChegada,
    status: row.status,
  });
}
