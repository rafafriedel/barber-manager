import { Router } from 'express';
import { z } from 'zod';
import type { UseCases } from '../../../container.js';
import { Perfil, StatusAgendamento } from '../../../domain/enums.js';
import { atorDe, requireRole } from '../middlewares/authenticate.js';
import { presentAgendamento } from '../presenters.js';
import { dataSchema, horaSchema, idParams, idSchema } from '../schemas/common.js';

const agendarSchema = z.object({
  barbeiroId: idSchema,
  servicoId: idSchema,
  data: dataSchema,
  hora: horaSchema,
  clienteId: idSchema.optional(),
});

const listarQuery = z.object({
  data: dataSchema.optional(),
  status: z.nativeEnum(StatusAgendamento).optional(),
  barbeiroId: idSchema.optional(),
  clienteId: idSchema.optional(),
});

export function agendamentoRoutes(useCases: UseCases['agendamentos']) {
  const router = Router();

  router.get('/', async (req, res) => {
    const filtro = listarQuery.parse(req.query);
    res.json(await useCases.listar.execute({ ator: atorDe(req), filtro }));
  });

  router.post('/', requireRole(Perfil.CLIENTE, Perfil.ADMINISTRADOR), async (req, res) => {
    const agendamento = await useCases.agendar.execute({ ator: atorDe(req), ...agendarSchema.parse(req.body) });
    res.status(201).json(presentAgendamento(agendamento));
  });

  router.post('/:id/cancelar', requireRole(Perfil.CLIENTE, Perfil.ADMINISTRADOR), async (req, res) => {
    const { id } = idParams.parse(req.params);
    res.json(presentAgendamento(await useCases.cancelar.execute({ ator: atorDe(req), id })));
  });

  router.post('/:id/concluir', requireRole(Perfil.BARBEIRO, Perfil.ADMINISTRADOR), async (req, res) => {
    const { id } = idParams.parse(req.params);
    res.json(presentAgendamento(await useCases.concluir.execute({ ator: atorDe(req), id })));
  });

  return router;
}
