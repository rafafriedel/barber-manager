import { Router } from 'express';
import { z } from 'zod';
import type { UseCases } from '../../../container.js';
import { Perfil } from '../../../domain/enums.js';
import { atorDe, requireRole } from '../middlewares/authenticate.js';
import { idParams } from '../schemas/common.js';

const servicoSchema = z.object({
  nome: z.string().trim().min(2).max(120),
  duracaoMinutos: z.number().int().min(5).max(480),
  precoCentavos: z.number().int().min(0).max(10_000_000),
});

export function servicoRoutes(useCases: UseCases['servicos']) {
  const router = Router();

  router.get('/', async (req, res) => {
    res.json(await useCases.listar.execute({ ator: atorDe(req) }));
  });

  router.post('/', requireRole(Perfil.ADMINISTRADOR), async (req, res) => {
    const servico = await useCases.cadastrar.execute({ ator: atorDe(req), dados: servicoSchema.parse(req.body) });
    res.status(201).json(servico);
  });

  router.patch('/:id', requireRole(Perfil.ADMINISTRADOR), async (req, res) => {
    const dados = servicoSchema.partial().extend({ ativo: z.boolean().optional() }).parse(req.body);
    const { id } = idParams.parse(req.params);
    res.json(await useCases.atualizar.execute({ ator: atorDe(req), id, dados }));
  });

  return router;
}
