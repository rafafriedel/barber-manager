const ref = (nome: string) => ({ $ref: `#/components/schemas/${nome}` });
const json = (schema: object) => ({ 'application/json': { schema } });
const corpo = (schema: object) => ({ required: true, content: json(schema) });
const ok = (descricao: string, schema?: object) => ({
  description: descricao,
  ...(schema ? { content: json(schema) } : {}),
});
const erros = (...codigos: Array<400 | 401 | 403 | 404 | 409 | 422>) =>
  Object.fromEntries(
    codigos.map((c) => [String(c), { description: DESCRICAO_ERRO[c], content: json(ref('Erro')) }]),
  );

const DESCRICAO_ERRO = {
  400: 'Dados inválidos',
  401: 'Não autenticado',
  403: 'Sem permissão para esta ação',
  404: 'Recurso não encontrado',
  409: 'Conflito (ex.: horário já ocupado)',
  422: 'Regra de negócio violada',
} as const;

const idPath = { name: 'id', in: 'path', required: true, schema: { type: 'integer', minimum: 1 } };
const dataQuery = (name: string, required: boolean, descricao?: string) => ({
  name,
  in: 'query',
  required,
  description: descricao,
  schema: { type: 'string', format: 'date', example: '2030-01-07' },
});

const seguro = [{ bearerAuth: [] }];

export const openApiDocument = {
  openapi: '3.0.3',
  info: {
    title: 'BarberManager API',
    version: '0.1.0',
    description:
      'API do BarberManager. Faça login em `POST /auth/login`, copie o `token` retornado e clique em **Authorize** para testar as rotas protegidas.\n\n' +
      'Usuários de demonstração (após `npm run prisma:seed`, senha `senha12345`): `admin@barbermanager.com`, `carlos@barbermanager.com` (barbeiro) e `cliente@barbermanager.com`.',
  },
  servers: [{ url: '/', description: 'Servidor atual' }],
  tags: [
    { name: 'Sistema' },
    { name: 'Autenticação' },
    { name: 'Serviços' },
    { name: 'Barbeiros' },
    { name: 'Agendamentos' },
    { name: 'Fila de espera' },
    { name: 'Relatórios' },
  ],
  components: {
    securitySchemes: { bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' } },
    schemas: {
      Erro: {
        type: 'object',
        properties: {
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', enum: ['VALIDATION', 'UNAUTHENTICATED', 'FORBIDDEN', 'NOT_FOUND', 'CONFLICT', 'BUSINESS_RULE', 'INTERNAL'] },
              message: { type: 'string' },
              details: {
                type: 'array',
                items: { type: 'object', properties: { campo: { type: 'string' }, mensagem: { type: 'string' } } },
              },
            },
          },
        },
      },
      Perfil: { type: 'string', enum: ['CLIENTE', 'BARBEIRO', 'ADMINISTRADOR'] },
      Usuario: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nome: { type: 'string' },
          email: { type: 'string', format: 'email' },
          telefone: { type: 'string' },
          perfil: ref('Perfil'),
          ativo: { type: 'boolean' },
          barbeiroId: { type: 'integer', description: 'Presente apenas para usuários com perfil BARBEIRO.' },
        },
      },
      Sessao: {
        type: 'object',
        properties: { usuario: ref('Usuario'), token: { type: 'string', description: 'JWT para o header Authorization: Bearer.' } },
      },
      RegistrarInput: {
        type: 'object',
        required: ['nome', 'email', 'senha', 'telefone'],
        properties: {
          nome: { type: 'string', minLength: 2, maxLength: 120, example: 'Maria Souza' },
          email: { type: 'string', format: 'email', example: 'maria@exemplo.com' },
          senha: { type: 'string', minLength: 8, maxLength: 72, format: 'password' },
          telefone: { type: 'string', minLength: 8, maxLength: 20, example: '(11) 91234-5678' },
        },
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'senha'],
        properties: {
          email: { type: 'string', format: 'email', example: 'admin@barbermanager.com' },
          senha: { type: 'string', format: 'password', example: 'senha12345' },
        },
      },
      Servico: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nome: { type: 'string' },
          duracaoMinutos: { type: 'integer' },
          precoCentavos: { type: 'integer', description: 'Valor em centavos.' },
          ativo: { type: 'boolean' },
        },
      },
      ServicoInput: {
        type: 'object',
        required: ['nome', 'duracaoMinutos', 'precoCentavos'],
        properties: {
          nome: { type: 'string', minLength: 2, maxLength: 120, example: 'Corte masculino' },
          duracaoMinutos: { type: 'integer', minimum: 5, maximum: 480, example: 30 },
          precoCentavos: { type: 'integer', minimum: 0, maximum: 10000000, example: 4500 },
        },
      },
      ServicoUpdate: {
        type: 'object',
        description: 'Todos os campos são opcionais.',
        properties: {
          nome: { type: 'string', minLength: 2, maxLength: 120 },
          duracaoMinutos: { type: 'integer', minimum: 5, maximum: 480 },
          precoCentavos: { type: 'integer', minimum: 0, maximum: 10000000 },
          ativo: { type: 'boolean' },
        },
      },
      Horario: {
        type: 'object',
        required: ['diaSemana', 'inicio', 'fim'],
        properties: {
          diaSemana: { type: 'integer', minimum: 0, maximum: 6, description: '0 = domingo ... 6 = sábado' },
          inicio: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '09:00' },
          fim: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '12:00' },
        },
      },
      Barbeiro: {
        type: 'object',
        description: 'email, telefone e comissaoPercentual só são retornados ao administrador.',
        properties: {
          id: { type: 'integer' },
          nome: { type: 'string' },
          especialidade: { type: 'string' },
          ativo: { type: 'boolean' },
          horarios: { type: 'array', items: ref('Horario') },
          email: { type: 'string', format: 'email' },
          telefone: { type: 'string' },
          comissaoPercentual: { type: 'number' },
        },
      },
      BarbeiroInput: {
        type: 'object',
        required: ['nome', 'email', 'senha', 'telefone', 'especialidade', 'comissaoPercentual'],
        properties: {
          nome: { type: 'string', minLength: 2, maxLength: 120 },
          email: { type: 'string', format: 'email' },
          senha: { type: 'string', minLength: 8, maxLength: 72, format: 'password' },
          telefone: { type: 'string', minLength: 8, maxLength: 20 },
          especialidade: { type: 'string', minLength: 2, maxLength: 120 },
          comissaoPercentual: { type: 'number', minimum: 0, maximum: 100, example: 40 },
        },
      },
      BarbeiroUpdate: {
        type: 'object',
        description: 'Todos os campos são opcionais.',
        properties: {
          nome: { type: 'string', minLength: 2, maxLength: 120 },
          telefone: { type: 'string', minLength: 8, maxLength: 20 },
          ativo: { type: 'boolean' },
          especialidade: { type: 'string', minLength: 2, maxLength: 120 },
          comissaoPercentual: { type: 'number', minimum: 0, maximum: 100 },
        },
      },
      HorariosInput: {
        type: 'object',
        required: ['horarios'],
        properties: { horarios: { type: 'array', maxItems: 50, items: ref('Horario') } },
      },
      StatusAgendamento: { type: 'string', enum: ['PENDENTE', 'CONFIRMADO', 'CONCLUIDO', 'CANCELADO'] },
      Agendamento: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          clienteId: { type: 'integer' },
          barbeiroId: { type: 'integer' },
          servicoId: { type: 'integer' },
          data: { type: 'string', format: 'date' },
          inicio: { type: 'string', example: '09:00' },
          fim: { type: 'string', example: '09:30' },
          precoCentavos: { type: 'integer' },
          status: ref('StatusAgendamento'),
        },
      },
      AgendamentoInput: {
        type: 'object',
        required: ['barbeiroId', 'servicoId', 'data', 'hora'],
        properties: {
          barbeiroId: { type: 'integer', minimum: 1 },
          servicoId: { type: 'integer', minimum: 1 },
          data: { type: 'string', format: 'date', example: '2030-01-07' },
          hora: { type: 'string', pattern: '^([01]\\d|2[0-3]):[0-5]\\d$', example: '09:00' },
          clienteId: { type: 'integer', minimum: 1, description: 'Usado pelo administrador para agendar em nome de um cliente.' },
        },
      },
      StatusFila: { type: 'string', enum: ['AGUARDANDO', 'EM_ATENDIMENTO', 'ATENDIDO', 'DESISTIU'] },
      EntradaFila: {
        type: 'object',
        properties: {
          id: { type: 'integer' },
          nomeCliente: { type: 'string' },
          clienteId: { type: 'integer' },
          status: ref('StatusFila'),
          horaChegada: { type: 'string', format: 'date-time' },
          servico: { type: 'object', properties: { id: { type: 'integer' }, nome: { type: 'string' } } },
          barbeiro: {
            type: 'object',
            nullable: true,
            properties: { id: { type: 'integer' }, nome: { type: 'string' } },
          },
          posicao: { type: 'integer', nullable: true, description: 'Posição entre os que aguardam (1 = próximo).' },
          esperaEstimadaMin: { type: 'integer', nullable: true },
        },
      },
      RelatorioGerencial: {
        type: 'object',
        properties: {
          periodo: { type: 'object', properties: { de: { type: 'string', format: 'date' }, ate: { type: 'string', format: 'date' } } },
          totais: {
            type: 'object',
            properties: {
              agendamentos: { type: 'integer' },
              atendimentosRealizados: { type: 'integer' },
              cancelamentos: { type: 'integer' },
            },
          },
          porBarbeiro: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                barbeiroId: { type: 'integer' },
                nome: { type: 'string' },
                atendimentosRealizados: { type: 'integer' },
                cancelamentos: { type: 'integer' },
                minutosAgendados: { type: 'integer' },
                minutosDisponiveis: { type: 'integer' },
                ocupacaoPercentual: { type: 'number', description: 'De 0 a 100.' },
              },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: { tags: ['Sistema'], summary: 'Verifica se a API está no ar', responses: { 200: ok('API saudável', { type: 'object', properties: { status: { type: 'string', example: 'ok' } } }) } },
    },
    '/auth/registrar': {
      post: {
        tags: ['Autenticação'],
        summary: 'Cadastra um novo cliente',
        requestBody: corpo(ref('RegistrarInput')),
        responses: { 201: ok('Cliente criado', ref('Sessao')), ...erros(400, 409) },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Autenticação'],
        summary: 'Autentica e retorna o token JWT',
        requestBody: corpo(ref('LoginInput')),
        responses: { 200: ok('Sessão iniciada', ref('Sessao')), ...erros(400, 401) },
      },
    },
    '/auth/me': {
      get: {
        tags: ['Autenticação'],
        summary: 'Retorna o usuário autenticado',
        security: seguro,
        responses: { 200: ok('Usuário atual', ref('Usuario')), ...erros(401) },
      },
    },
    '/servicos': {
      get: {
        tags: ['Serviços'],
        summary: 'Lista os serviços',
        security: seguro,
        responses: { 200: ok('Lista de serviços', { type: 'array', items: ref('Servico') }), ...erros(401) },
      },
      post: {
        tags: ['Serviços'],
        summary: 'Cadastra um serviço (administrador)',
        security: seguro,
        requestBody: corpo(ref('ServicoInput')),
        responses: { 201: ok('Serviço criado', ref('Servico')), ...erros(400, 401, 403) },
      },
    },
    '/servicos/{id}': {
      patch: {
        tags: ['Serviços'],
        summary: 'Atualiza um serviço (administrador)',
        security: seguro,
        parameters: [idPath],
        requestBody: corpo(ref('ServicoUpdate')),
        responses: { 200: ok('Serviço atualizado', ref('Servico')), ...erros(400, 401, 403, 404) },
      },
    },
    '/barbeiros': {
      get: {
        tags: ['Barbeiros'],
        summary: 'Lista os barbeiros',
        security: seguro,
        responses: { 200: ok('Lista de barbeiros', { type: 'array', items: ref('Barbeiro') }), ...erros(401) },
      },
      post: {
        tags: ['Barbeiros'],
        summary: 'Cadastra um barbeiro (administrador)',
        security: seguro,
        requestBody: corpo(ref('BarbeiroInput')),
        responses: { 201: ok('Barbeiro criado', ref('Barbeiro')), ...erros(400, 401, 403, 409) },
      },
    },
    '/barbeiros/{id}': {
      patch: {
        tags: ['Barbeiros'],
        summary: 'Atualiza um barbeiro (administrador)',
        security: seguro,
        parameters: [idPath],
        requestBody: corpo(ref('BarbeiroUpdate')),
        responses: { 200: ok('Barbeiro atualizado', ref('Barbeiro')), ...erros(400, 401, 403, 404) },
      },
    },
    '/barbeiros/{id}/horarios': {
      put: {
        tags: ['Barbeiros'],
        summary: 'Define a agenda de trabalho semanal (administrador ou o próprio barbeiro)',
        security: seguro,
        parameters: [idPath],
        requestBody: corpo(ref('HorariosInput')),
        responses: { 200: ok('Barbeiro com horários atualizados', ref('Barbeiro')), ...erros(400, 401, 403, 404, 422) },
      },
    },
    '/barbeiros/{id}/horarios-disponiveis': {
      get: {
        tags: ['Barbeiros'],
        summary: 'Consulta os horários livres de um barbeiro para um serviço em uma data',
        security: seguro,
        parameters: [
          idPath,
          { name: 'servicoId', in: 'query', required: true, schema: { type: 'integer', minimum: 1 } },
          dataQuery('data', true),
        ],
        responses: {
          200: ok('Horários livres', { type: 'object', properties: { horarios: { type: 'array', items: { type: 'string', example: '09:00' } } } }),
          ...erros(400, 401, 404),
        },
      },
    },
    '/agendamentos': {
      get: {
        tags: ['Agendamentos'],
        summary: 'Lista agendamentos (clientes e barbeiros veem apenas os seus)',
        security: seguro,
        parameters: [
          dataQuery('data', false),
          { name: 'status', in: 'query', schema: ref('StatusAgendamento') },
          { name: 'barbeiroId', in: 'query', schema: { type: 'integer', minimum: 1 } },
          { name: 'clienteId', in: 'query', schema: { type: 'integer', minimum: 1 } },
        ],
        responses: { 200: ok('Lista de agendamentos', { type: 'array', items: ref('Agendamento') }), ...erros(400, 401) },
      },
      post: {
        tags: ['Agendamentos'],
        summary: 'Cria um agendamento (cliente ou administrador)',
        security: seguro,
        requestBody: corpo(ref('AgendamentoInput')),
        responses: { 201: ok('Agendamento criado', ref('Agendamento')), ...erros(400, 401, 403, 404, 409, 422) },
      },
    },
    '/agendamentos/{id}/cancelar': {
      post: {
        tags: ['Agendamentos'],
        summary: 'Cancela um agendamento (cliente ou administrador)',
        security: seguro,
        parameters: [idPath],
        responses: { 200: ok('Agendamento cancelado', ref('Agendamento')), ...erros(401, 403, 404, 422) },
      },
    },
    '/agendamentos/{id}/concluir': {
      post: {
        tags: ['Agendamentos'],
        summary: 'Conclui um agendamento (barbeiro ou administrador)',
        security: seguro,
        parameters: [idPath],
        responses: { 200: ok('Agendamento concluído', ref('Agendamento')), ...erros(401, 403, 404, 422) },
      },
    },
    '/fila': {
      get: {
        tags: ['Fila de espera'],
        summary: 'Lista a fila ativa (administrador ou barbeiro)',
        security: seguro,
        responses: { 200: ok('Fila de espera', { type: 'array', items: ref('EntradaFila') }), ...erros(401, 403) },
      },
      post: {
        tags: ['Fila de espera'],
        summary: 'Entra na fila (cliente)',
        security: seguro,
        requestBody: corpo({ type: 'object', required: ['servicoId'], properties: { servicoId: { type: 'integer', minimum: 1 } } }),
        responses: { 201: ok('Entrada criada'), ...erros(400, 401, 403, 404, 409, 422) },
      },
    },
    '/fila/minha-posicao': {
      get: {
        tags: ['Fila de espera'],
        summary: 'Consulta a posição do cliente na fila',
        security: seguro,
        responses: { 200: ok('Posição atual', ref('EntradaFila')), ...erros(401, 403, 404) },
      },
    },
    '/fila/chamar-proximo': {
      post: {
        tags: ['Fila de espera'],
        summary: 'Chama o próximo cliente da fila (administrador ou barbeiro)',
        security: seguro,
        requestBody: {
          content: json({
            type: 'object',
            properties: { barbeiroId: { type: 'integer', minimum: 1, description: 'Obrigatório para o administrador.' } },
          }),
        },
        responses: { 200: ok('Entrada chamada'), ...erros(400, 401, 403, 404, 422) },
      },
    },
    '/fila/{id}/concluir': {
      post: {
        tags: ['Fila de espera'],
        summary: 'Conclui o atendimento da fila (administrador ou barbeiro)',
        security: seguro,
        parameters: [idPath],
        responses: { 204: { description: 'Atendimento concluído' }, ...erros(401, 403, 404, 422) },
      },
    },
    '/fila/{id}/desistir': {
      post: {
        tags: ['Fila de espera'],
        summary: 'Desiste da fila (cliente ou administrador)',
        security: seguro,
        parameters: [idPath],
        responses: { 204: { description: 'Desistência registrada' }, ...erros(401, 403, 404, 422) },
      },
    },
    '/relatorios/gerencial': {
      get: {
        tags: ['Relatórios'],
        summary: 'Relatório gerencial do período (administrador)',
        security: seguro,
        parameters: [dataQuery('de', true, 'Data inicial'), dataQuery('ate', true, 'Data final (máximo de 366 dias)')],
        responses: { 200: ok('Relatório', ref('RelatorioGerencial')), ...erros(400, 401, 403) },
      },
    },
  },
};
