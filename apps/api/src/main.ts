import { createApp } from './presentation/http/app.js';
import { buildUseCases } from './container.js';
import { loadEnv } from './infrastructure/config/env.js';
import { SystemClock } from './infrastructure/config/system-clock.js';
import { createPrismaClient } from './infrastructure/prisma/client.js';
import {
  PrismaAgendamentoRepository,
  PrismaBarbeiroRepository,
  PrismaFilaRepository,
  PrismaServicoRepository,
  PrismaUsuarioRepository,
} from './infrastructure/prisma/repositories.js';
import { BcryptPasswordHasher } from './infrastructure/security/bcrypt-password-hasher.js';
import { JwtTokenService } from './infrastructure/security/jwt-token-service.js';

const env = loadEnv();
const prisma = createPrismaClient();
const tokens = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

const useCases = buildUseCases(
  {
    usuarios: new PrismaUsuarioRepository(prisma),
    barbeiros: new PrismaBarbeiroRepository(prisma),
    servicos: new PrismaServicoRepository(prisma),
    agendamentos: new PrismaAgendamentoRepository(prisma),
    fila: new PrismaFilaRepository(prisma),
  },
  { hasher: new BcryptPasswordHasher(), tokens, clock: new SystemClock(env.TZ_OFFSET_MINUTES) },
);

const app = createApp({
  useCases,
  tokens,
  corsOrigins: env.CORS_ORIGINS,
  production: env.NODE_ENV === 'production',
});

const server = app.listen(env.PORT, () => {
  console.log(`BarberManager API ouvindo na porta ${env.PORT}`);
});

async function shutdown() {
  server.close();
  await prisma.$disconnect();
  process.exit(0);
}
process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
