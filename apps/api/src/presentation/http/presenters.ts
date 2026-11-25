import type { Agendamento } from '../../domain/entities/agendamento.js';
import type { Barbeiro } from '../../domain/entities/barbeiro.js';
import type { Ator } from '../../domain/entities/usuario.js';
import { Perfil } from '../../domain/enums.js';
import { minutosParaHora } from '../../domain/time.js';

export function presentAgendamento(a: Agendamento) {
  return {
    id: a.id,
    clienteId: a.clienteId,
    barbeiroId: a.barbeiroId,
    servicoId: a.servicoId,
    data: a.data,
    inicio: minutosParaHora(a.inicioMin),
    fim: minutosParaHora(a.fimMin),
    precoCentavos: a.precoCentavos,
    status: a.status,
  };
}

/** Dados de contato e comissão só são expostos ao administrador. */
export function presentBarbeiro(b: Barbeiro, ator: Ator) {
  const publico = {
    id: b.id,
    nome: b.nome,
    especialidade: b.especialidade,
    ativo: b.ativo,
    horarios: b.horarios.map((h) => ({
      diaSemana: h.diaSemana,
      inicio: minutosParaHora(h.inicioMin),
      fim: minutosParaHora(h.fimMin),
    })),
  };
  if (ator.perfil !== Perfil.ADMINISTRADOR) return publico;
  return { ...publico, email: b.email, telefone: b.telefone, comissaoPercentual: b.comissaoPercentual };
}
