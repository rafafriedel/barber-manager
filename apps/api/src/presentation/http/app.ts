import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import swaggerUi from 'swagger-ui-express';
import type { TokenService } from '../../application/ports/ports.js';
import type { UseCases } from '../../container.js';
import { authenticate } from './middlewares/authenticate.js';
import { errorHandler, notFoundHandler } from './middlewares/error-handler.js';
import { openApiDocument } from './openapi.js';
import { agendamentoRoutes } from './routes/agendamento-routes.js';
import { authRoutes } from './routes/auth-routes.js';
import { barbeiroRoutes } from './routes/barbeiro-routes.js';
import { filaRoutes } from './routes/fila-routes.js';
import { relatorioRoutes } from './routes/relatorio-routes.js';
import { servicoRoutes } from './routes/servico-routes.js';

export interface AppOptions {
  useCases: UseCases;
  tokens: TokenService;
  corsOrigins: string[];
  /** Ativa rate limit nas rotas de autenticação e confia no proxy reverso (produção). */
  production?: boolean;
  logError?: (err: unknown) => void;
}

export function createApp({ useCases, tokens, corsOrigins, production = false, logError }: AppOptions): Express {
  const app = express();
  if (production) app.set('trust proxy', 1);

  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: corsOrigins }));
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/docs.json', (_req, res) => {
    res.json(openApiDocument);
  });
  app.use('/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument, { customSiteTitle: 'BarberManager API' }));

  const protegido = authenticate(tokens);
  app.use('/auth', authRoutes(useCases.auth, tokens, production));
  app.use('/servicos', protegido, servicoRoutes(useCases.servicos));
  app.use('/barbeiros', protegido, barbeiroRoutes(useCases.barbeiros, useCases.agendamentos));
  app.use('/agendamentos', protegido, agendamentoRoutes(useCases.agendamentos));
  app.use('/fila', protegido, filaRoutes(useCases.fila));
  app.use('/relatorios', protegido, relatorioRoutes(useCases.relatorios));

  app.use(notFoundHandler);
  app.use(errorHandler(logError));
  return app;
}
