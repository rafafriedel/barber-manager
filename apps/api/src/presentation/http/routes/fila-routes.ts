import { Router } from 'express';
import { z } from 'zod';
import type { UseCases } from '../../../container.js';
import { Perfil } from '../../../domain/enums.js';
import { atorDe, requireRole } from '../middlewares/authenticate.js';
import { idParams, idSchema } from '../schemas/common.js';

const entrarSchema = z.object({ servicoId: idSchema });

const chamarSchema = z.object({ barbeiroId: idSchema.optional() });

export function filaRoutes(useCases: UseCases['fila']) {
  const router = Router();

  router.get('/', requireRole(Perfil.ADMINISTRADOR, Perfil.BARBEIRO), async (req, res) => {
    res.json(await useCases.listar.execute({ ator: atorDe(req) }));
  });

  router.get('/minha-posicao', requireRole(Perfil.CLIENTE), async (req, res) => {
    res.json(await useCases.minhaPosicao.execute({ ator: atorDe(req) }));
  });

  router.post('/', requireRole(Perfil.CLIENTE), async (req, res) => {
    const entrada = await useCases.entrar.execute({ ator: atorDe(req), ...entrarSchema.parse(req.body) });
    res.status(201).json(entrada);
  });

  router.post('/chamar-proximo', requireRole(Perfil.ADMINISTRADOR, Perfil.BARBEIRO), async (req, res) => {
    const { barbeiroId } = chamarSchema.parse(req.body ?? {});
    res.json(await useCases.chamarProximo.execute({ ator: atorDe(req), barbeiroId }));
  });

  router.post('/:id/concluir', requireRole(Perfil.ADMINISTRADOR, Perfil.BARBEIRO), async (req, res) => {
    const { id } = idParams.parse(req.params);
    await useCases.concluir.execute({ ator: atorDe(req), id });
    res.status(204).end();
  });

  router.post('/:id/desistir', requireRole(Perfil.ADMINISTRADOR, Perfil.CLIENTE), async (req, res) => {
    const { id } = idParams.parse(req.params);
    await useCases.desistir.execute({ ator: atorDe(req), id });
    res.status(204).end();
  });

  return router;
}
