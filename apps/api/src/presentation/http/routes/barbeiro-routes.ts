import { Router } from 'express';
import { z } from 'zod';
import type { UseCases } from '../../../container.js';
import { Perfil } from '../../../domain/enums.js';
import { horaParaMinutos } from '../../../domain/time.js';
import { atorDe, requireRole } from '../middlewares/authenticate.js';
import { presentBarbeiro } from '../presenters.js';
import { dataSchema, emailSchema, horaSchema, idParams, idSchema, senhaSchema, telefoneSchema } from '../schemas/common.js';

const comissaoSchema = z.number().min(0).max(100);

const cadastrarSchema = z.object({
  nome: z.string().trim().min(2).max(120),
  email: emailSchema,
  senha: senhaSchema,
  telefone: telefoneSchema,
  especialidade: z.string().trim().min(2).max(120),
  comissaoPercentual: comissaoSchema,
});

const atualizarSchema = z.object({
  nome: z.string().trim().min(2).max(120).optional(),
  telefone: telefoneSchema.optional(),
  ativo: z.boolean().optional(),
  especialidade: z.string().trim().min(2).max(120).optional(),
  comissaoPercentual: comissaoSchema.optional(),
});

const horariosSchema = z.object({
  horarios: z
    .array(
      z.object({
        diaSemana: z.number().int().min(0).max(6),
        inicio: horaSchema,
        fim: horaSchema,
      }),
    )
    .max(50),
});

const disponibilidadeQuery = z.object({ servicoId: idSchema, data: dataSchema });

export function barbeiroRoutes(useCases: UseCases['barbeiros'], agendamentos: UseCases['agendamentos']) {
  const router = Router();

  router.get('/', async (req, res) => {
    const ator = atorDe(req);
    const lista = await useCases.listar.execute({ ator });
    res.json(lista.map((b) => presentBarbeiro(b, ator)));
  });

  router.post('/', requireRole(Perfil.ADMINISTRADOR), async (req, res) => {
    const ator = atorDe(req);
    const barbeiro = await useCases.cadastrar.execute({ ator, ...cadastrarSchema.parse(req.body) });
    res.status(201).json(presentBarbeiro(barbeiro, ator));
  });

  router.patch('/:id', requireRole(Perfil.ADMINISTRADOR), async (req, res) => {
    const ator = atorDe(req);
    const { id } = idParams.parse(req.params);
    const barbeiro = await useCases.atualizar.execute({ ator, id, dados: atualizarSchema.parse(req.body) });
    res.json(presentBarbeiro(barbeiro, ator));
  });

  router.put('/:id/horarios', requireRole(Perfil.ADMINISTRADOR, Perfil.BARBEIRO), async (req, res) => {
    const ator = atorDe(req);
    const { id } = idParams.parse(req.params);
    const { horarios } = horariosSchema.parse(req.body);
    const barbeiro = await useCases.definirHorarios.execute({
      ator,
      barbeiroId: id,
      horarios: horarios.map((h) => ({
        diaSemana: h.diaSemana,
        inicioMin: horaParaMinutos(h.inicio),
        fimMin: horaParaMinutos(h.fim),
      })),
    });
    res.json(presentBarbeiro(barbeiro, ator));
  });

  router.get('/:id/horarios-disponiveis', async (req, res) => {
    const { id } = idParams.parse(req.params);
    const { servicoId, data } = disponibilidadeQuery.parse(req.query);
    res.json({ horarios: await agendamentos.consultarHorarios.execute({ barbeiroId: id, servicoId, data }) });
  });

  return router;
}
