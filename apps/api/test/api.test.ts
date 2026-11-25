import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { buildUseCases } from '../src/container.js';
import { JwtTokenService } from '../src/infrastructure/security/jwt-token-service.js';
import { createApp } from '../src/presentation/http/app.js';
import { FakeHasher, FixedClock, criarRepositorios } from './support/in-memory.js';

const SEGREDO = 'segredo-de-testes-com-mais-de-32-caracteres';
const HOJE = '2030-01-07'; // segunda-feira
const AMANHA = '2030-01-08';

async function iniciar() {
  const repos = criarRepositorios();
  const tokens = new JwtTokenService(SEGREDO, '1h');
  const hasher = new FakeHasher();
  const useCases = buildUseCases(repos, { hasher, tokens, clock: new FixedClock() });
  const app = createApp({ useCases, tokens, corsOrigins: ['http://localhost:5173'], logError: () => {} });

  // Administrador criado direto no repositório (não existe auto-cadastro de admin).
  await repos.usuarios.criar({
    nome: 'Admin', email: 'admin@x.com', telefone: '11999999999', perfil: 'ADMINISTRADOR', senhaHash: await hasher.hash('senha12345'),
  });
  return { app, repos };
}

type App = Awaited<ReturnType<typeof iniciar>>['app'];

async function login(app: App, email: string, senha = 'senha12345') {
  const res = await request(app).post('/auth/login').send({ email, senha });
  return { token: res.body.token as string, status: res.status };
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

describe('API BarberManager', () => {
  let app: App;
  let admin: string;
  let barbeiroId: number;
  let servicoId: number;
  let cliente: string;

  beforeEach(async () => {
    ({ app } = await iniciar());
    admin = (await login(app, 'admin@x.com')).token;

    const servico = await request(app).post('/servicos').set(auth(admin))
      .send({ nome: 'Corte', duracaoMinutos: 30, precoCentavos: 5000 });
    servicoId = servico.body.id;

    const barbeiro = await request(app).post('/barbeiros').set(auth(admin)).send({
      nome: 'Carlos', email: 'carlos@x.com', senha: 'senha12345', telefone: '11988888888',
      especialidade: 'Clássico', comissaoPercentual: 40,
    });
    barbeiroId = barbeiro.body.id;

    const tokenBarbeiro = (await login(app, 'carlos@x.com')).token;
    const horarios = [1, 2].map((diaSemana) => ({ diaSemana, inicio: '09:00', fim: '12:00' }));
    await request(app).put(`/barbeiros/${barbeiroId}/horarios`).set(auth(tokenBarbeiro)).send({ horarios }).expect(200);

    const registro = await request(app).post('/auth/registrar')
      .send({ nome: 'João', email: 'joao@x.com', senha: 'senha12345', telefone: '11977777777' });
    expect(registro.status).toBe(201);
    cliente = registro.body.token;
  });

  describe('autenticação e autorização', () => {
    it('rejeita acesso sem token e credenciais inválidas', async () => {
      await request(app).get('/servicos').expect(401);
      expect((await login(app, 'joao@x.com', 'errada!!!')).status).toBe(401);
    });

    it('impede cliente de cadastrar serviços e barbeiros', async () => {
      await request(app).post('/servicos').set(auth(cliente)).send({ nome: 'X', duracaoMinutos: 30, precoCentavos: 1 }).expect(403);
      await request(app).get('/relatorios/gerencial?de=2030-01-01&ate=2030-01-31').set(auth(cliente)).expect(403);
    });

    it('não expõe senha, e-mail ou comissão do barbeiro para clientes', async () => {
      const res = await request(app).get('/barbeiros').set(auth(cliente)).expect(200);
      expect(res.body[0]).not.toHaveProperty('comissaoPercentual');
      expect(res.body[0]).not.toHaveProperty('email');
      const me = await request(app).get('/auth/me').set(auth(cliente)).expect(200);
      expect(me.body).not.toHaveProperty('senhaHash');
    });

    it('valida o payload com mensagens por campo', async () => {
      const res = await request(app).post('/auth/registrar').send({ nome: 'A', email: 'x', senha: '123', telefone: '1' });
      expect(res.status).toBe(400);
      expect(res.body.error.details.length).toBeGreaterThan(0);
    });
  });

  describe('agendamento', () => {
    const agendar = (token: string, hora: string, data = AMANHA) =>
      request(app).post('/agendamentos').set(auth(token)).send({ barbeiroId, servicoId, data, hora });

    it('lista horários livres e confirma o agendamento', async () => {
      const livres = await request(app)
        .get(`/barbeiros/${barbeiroId}/horarios-disponiveis?servicoId=${servicoId}&data=${AMANHA}`).set(auth(cliente)).expect(200);
      expect(livres.body.horarios).toEqual(['09:00', '09:30', '10:00', '10:30', '11:00', '11:30']);

      const res = await agendar(cliente, '09:00').expect(201);
      expect(res.body).toMatchObject({ status: 'CONFIRMADO', inicio: '09:00', fim: '09:30' });
    });

    it('impede double-booking e horários fora da grade', async () => {
      await agendar(cliente, '10:00').expect(201);
      expect((await agendar(cliente, '10:00')).status).toBe(409);
      expect((await agendar(cliente, '20:00')).status).toBe(409);
      expect((await agendar(cliente, '10:00', '2030-01-09')).status).toBe(409); // quarta: sem expediente
    });

    it('não oferece horários que já passaram hoje', async () => {
      const res = await request(app)
        .get(`/barbeiros/${barbeiroId}/horarios-disponiveis?servicoId=${servicoId}&data=${HOJE}`).set(auth(cliente));
      expect(res.body.horarios).toEqual(['10:00', '10:30', '11:00', '11:30']);
    });

    it('libera o horário após o cancelamento e protege agendamentos de outros clientes', async () => {
      const ag = await agendar(cliente, '09:00').expect(201);
      const outro = (await request(app).post('/auth/registrar')
        .send({ nome: 'Maria', email: 'maria@x.com', senha: 'senha12345', telefone: '11966666666' })).body.token;

      await request(app).post(`/agendamentos/${ag.body.id}/cancelar`).set(auth(outro)).expect(403);
      await request(app).post(`/agendamentos/${ag.body.id}/cancelar`).set(auth(cliente)).expect(200);
      await request(app).post(`/agendamentos/${ag.body.id}/cancelar`).set(auth(cliente)).expect(422);
      await agendar(outro, '09:00').expect(201);
    });

    it('cada perfil enxerga apenas o seu escopo na listagem', async () => {
      await agendar(cliente, '09:00').expect(201);
      const outro = (await request(app).post('/auth/registrar')
        .send({ nome: 'Maria', email: 'maria@x.com', senha: 'senha12345', telefone: '11966666666' })).body.token;
      await agendar(outro, '09:30').expect(201);

      expect((await request(app).get('/agendamentos').set(auth(cliente))).body).toHaveLength(1);
      expect((await request(app).get('/agendamentos').set(auth(admin))).body).toHaveLength(2);
      const barbeiro = (await login(app, 'carlos@x.com')).token;
      const agenda = await request(app).get(`/agendamentos?data=${AMANHA}`).set(auth(barbeiro));
      expect(agenda.body.map((a: { inicio: string }) => a.inicio)).toEqual(['09:00', '09:30']);
    });
  });

  describe('conclusão e relatório', () => {
    it('conclui o atendimento e alimenta o relatório gerencial (admin)', async () => {
      const ag = await request(app).post('/agendamentos').set(auth(cliente))
        .send({ barbeiroId, servicoId, data: AMANHA, hora: '09:00' }).expect(201);
      const cancelado = await request(app).post('/agendamentos').set(auth(cliente))
        .send({ barbeiroId, servicoId, data: AMANHA, hora: '09:30' }).expect(201);
      await request(app).post(`/agendamentos/${cancelado.body.id}/cancelar`).set(auth(cliente)).expect(200);
      const barbeiro = (await login(app, 'carlos@x.com')).token;

      const concluido = await request(app).post(`/agendamentos/${ag.body.id}/concluir`).set(auth(barbeiro));
      expect(concluido.status).toBe(200);
      expect(concluido.body.status).toBe('CONCLUIDO');
      await request(app).post(`/agendamentos/${ag.body.id}/concluir`).set(auth(barbeiro)).expect(422);

      const relatorio = await request(app).get('/relatorios/gerencial?de=2030-01-08&ate=2030-01-08').set(auth(admin)).expect(200);
      expect(relatorio.body.totais).toEqual({ agendamentos: 2, atendimentosRealizados: 1, cancelamentos: 1 });
      // Terça, 09:00–12:00 = 180 min de expediente; 30 min concluídos.
      expect(relatorio.body.porBarbeiro[0]).toMatchObject({ minutosAgendados: 30, minutosDisponiveis: 180, ocupacaoPercentual: 17 });
    });

    it('relatório é exclusivo do administrador', async () => {
      const barbeiro = (await login(app, 'carlos@x.com')).token;
      await request(app).get('/relatorios/gerencial?de=2030-01-01&ate=2030-01-31').set(auth(barbeiro)).expect(403);
      await request(app).get('/relatorios/gerencial?de=2030-01-31&ate=2030-01-01').set(auth(admin)).expect(400);
    });

    it('não permite que outro barbeiro conclua o atendimento', async () => {
      const ag = await request(app).post('/agendamentos').set(auth(cliente))
        .send({ barbeiroId, servicoId, data: AMANHA, hora: '09:00' }).expect(201);
      await request(app).post('/barbeiros').set(auth(admin)).send({
        nome: 'Rafael', email: 'rafael@x.com', senha: 'senha12345', telefone: '11955555555', especialidade: 'Barba', comissaoPercentual: 30,
      }).expect(201);
      const outro = (await login(app, 'rafael@x.com')).token;
      await request(app).post(`/agendamentos/${ag.body.id}/concluir`).set(auth(outro)).expect(403);
    });
  });

  describe('fila de espera', () => {
    it('cliente entra na fila, consulta posição e é chamado por um barbeiro', async () => {
      const barbeiro = (await login(app, 'carlos@x.com')).token;
      const maria = (await request(app).post('/auth/registrar')
        .send({ nome: 'Maria', email: 'maria@x.com', senha: 'senha12345', telefone: '11966666666' })).body.token;
      await request(app).post('/fila').set(auth(maria)).send({ servicoId }).expect(201);
      await request(app).post('/fila').set(auth(admin)).send({ servicoId }).expect(403);
      const entrada = await request(app).post('/fila').set(auth(cliente)).send({ servicoId }).expect(201);
      expect(entrada.body).toMatchObject({ posicao: 2, esperaEstimadaMin: 30, status: 'AGUARDANDO' });

      await request(app).post('/fila').set(auth(cliente)).send({ servicoId }).expect(409);

      const primeiro = await request(app).post('/fila/chamar-proximo').set(auth(barbeiro)).send({}).expect(200);
      expect(primeiro.body).toMatchObject({ nomeCliente: 'Maria', status: 'EM_ATENDIMENTO' });
      // Barbeiro ocupado não chama outro antes de concluir.
      await request(app).post('/fila/chamar-proximo').set(auth(barbeiro)).send({}).expect(422);

      const minha = await request(app).get('/fila/minha-posicao').set(auth(cliente)).expect(200);
      expect(minha.body.posicao).toBe(1);

      await request(app).post(`/fila/${primeiro.body.id}/concluir`).set(auth(barbeiro)).expect(204);
      const segundo = await request(app).post('/fila/chamar-proximo').set(auth(barbeiro)).send({}).expect(200);
      expect(segundo.body.nomeCliente).toBe('João');
    });

    it('cliente pode desistir da própria entrada, mas não da de outro', async () => {
      const entrada = await request(app).post('/fila').set(auth(cliente)).send({ servicoId }).expect(201);
      const outro = (await request(app).post('/auth/registrar')
        .send({ nome: 'Maria', email: 'maria@x.com', senha: 'senha12345', telefone: '11966666666' })).body.token;
      await request(app).post(`/fila/${entrada.body.id}/desistir`).set(auth(outro)).expect(403);
      await request(app).post(`/fila/${entrada.body.id}/desistir`).set(auth(cliente)).expect(204);
      await request(app).get('/fila/minha-posicao').set(auth(cliente)).expect(404);
    });
  });

  it('expõe a documentação OpenAPI em /docs.json e a interface Swagger em /docs', async () => {
    const { app } = await iniciar();
    const spec = await request(app).get('/docs.json').expect(200);
    expect(spec.body.openapi).toMatch(/^3\./);
    expect(Object.keys(spec.body.paths)).toContain('/auth/login');
    await request(app).get('/docs/').expect(200).expect('Content-Type', /html/);
  });
});
