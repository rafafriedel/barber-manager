import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import type { TokenService } from '../../../application/ports/ports.js';
import type { UseCases } from '../../../container.js';
import { authenticate, atorDe } from '../middlewares/authenticate.js';
import { emailSchema, senhaSchema, telefoneSchema } from '../schemas/common.js';

const registrarSchema = z.object({
  nome: z.string().trim().min(2).max(120),
  email: emailSchema,
  senha: senhaSchema,
  telefone: telefoneSchema,
});

const loginSchema = z.object({ email: emailSchema, senha: z.string().min(1).max(72) });

export function authRoutes(useCases: UseCases['auth'], tokens: TokenService, limitarTentativas: boolean) {
  const router = Router();
  const limiter = limitarTentativas
    ? rateLimit({ windowMs: 15 * 60_000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false })
    : (_req: unknown, _res: unknown, next: () => void) => next();

  router.post('/registrar', limiter, async (req, res) => {
    const sessao = await useCases.registrarCliente.execute(registrarSchema.parse(req.body));
    res.status(201).json(sessao);
  });

  router.post('/login', limiter, async (req, res) => {
    res.json(await useCases.autenticar.execute(loginSchema.parse(req.body)));
  });

  router.get('/me', authenticate(tokens), async (req, res) => {
    res.json(await useCases.obterUsuarioAtual.execute({ id: atorDe(req).id }));
  });

  return router;
}
