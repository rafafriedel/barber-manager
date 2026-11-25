import { Router } from 'express';
import { z } from 'zod';
import type { UseCases } from '../../../container.js';
import { Perfil } from '../../../domain/enums.js';
import { atorDe, requireRole } from '../middlewares/authenticate.js';
import { dataSchema } from '../schemas/common.js';

const querySchema = z.object({ de: dataSchema, ate: dataSchema });

export function relatorioRoutes(useCases: UseCases['relatorios']) {
  const router = Router();

  router.get('/gerencial', requireRole(Perfil.ADMINISTRADOR), async (req, res) => {
    res.json(await useCases.gerar.execute({ ator: atorDe(req), ...querySchema.parse(req.query) }));
  });

  return router;
}
