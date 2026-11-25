import { z } from 'zod';

export const idSchema = z.coerce.number().int().positive();

export const dataSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use o formato AAAA-MM-DD.')
  .refine((v) => !Number.isNaN(Date.parse(`${v}T00:00:00Z`)) && new Date(`${v}T00:00:00Z`).toISOString().startsWith(v), 'Data inválida.');

export const horaSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'Use o formato HH:mm.');

export const senhaSchema = z.string().min(8, 'A senha deve ter ao menos 8 caracteres.').max(72);

export const emailSchema = z.string().trim().email('E-mail inválido.').max(160);

export const telefoneSchema = z.string().trim().min(8).max(20);

export const idParams = z.object({ id: idSchema });
