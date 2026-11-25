💈 BarberManager

Sistema de gestão e frente de caixa para barbearias, desenvolvido como projeto acadêmico da disciplina Experiência Profissional - Fábrica de Software (190976).

O projeto tem como objetivo desenvolver uma solução para auxiliar no gerenciamento de clientes, barbeiros, serviços, agendamentos, pagamentos e comissões, centralizando informações que fazem parte da rotina de uma barbearia.

📚 Contexto Acadêmico
Informação	Detalhe
Instituição	UNIASSELVI
Disciplina	Experiência Profissional - Fábrica de Software (190976)
Professor	Everton Pereira da Cruz
Avaliação	AV1
Apresentação	09/10/2026

Este projeto faz parte da avaliação da disciplina e será posteriormente utilizado como base para a implementação e desenvolvimento da aplicação na AV2.

🎯 Objetivo

Desenvolver um sistema para gerenciamento de uma barbearia, permitindo centralizar o controle de agendamentos, serviços, clientes, pagamentos e comissões dos barbeiros.

O sistema deverá proporcionar uma visão organizada dos atendimentos e auxiliar no controle operacional da barbearia.

🚀 Funcionalidades

Entre as principais funcionalidades previstas estão:

Cadastro de clientes

Cadastro de barbeiros

Cadastro de serviços

Agendamento de horários

Cancelamento de agendamentos

Atualização do status do atendimento

Registro de pagamentos

Cálculo de comissões

Controle básico do fluxo de caixa

Persistência dos dados em banco de dados

Consulta dos atendimentos e agendamentos

👥 Usuários do Sistema

O sistema será projetado considerando diferentes usuários e participantes da operação da barbearia:

Cliente: realiza e acompanha seus agendamentos;
Recepcionista: gerencia agenda, clientes, serviços e pagamentos;
Barbeiro: consulta seus atendimentos e acompanha suas comissões;
Administrador: gerencia as informações gerais do sistema.
🧩 Principais Módulos
📅 Agenda

Responsável pelo gerenciamento dos horários e atendimentos.

Possíveis estados de um agendamento:

Agendado → Em andamento → Finalizado

Também deverá ser possível realizar o cancelamento de um agendamento.

💰 Frente de Caixa

Responsável pelo fechamento dos atendimentos e registro dos pagamentos.

O módulo deverá permitir:

Identificar o serviço realizado;
Calcular o valor do atendimento;
Registrar o pagamento;
Calcular a comissão do barbeiro;
Finalizar o atendimento.
👤 Cadastro

Responsável pelo gerenciamento das informações de:

Clientes;
Barbeiros;
Serviços;
Usuários.
🏗️ Arquitetura e Modelagem

O projeto será documentado utilizando modelagem UML, contemplando:

Diagrama de Casos de Uso;
Diagrama de Atividades;
Diagrama de Classes;
Modelagem da Base de Dados.

Os diagramas serão desenvolvidos utilizando o draw.io / diagrams.net e versionados no GitHub.

🗄️ Banco de Dados

O sistema utilizará um banco de dados relacional para persistência das informações.

A modelagem deverá contemplar entidades relacionadas a:

Usuários
   │
   ├── Clientes
   └── Barbeiros

Agendamentos
   ├── Cliente
   ├── Barbeiro
   └── Serviço

Pagamentos
   ├── Agendamento
   └── Serviço

A estrutura definitiva será definida durante a etapa de modelagem do projeto.

🛠️ Tecnologias

Linguagem: TypeScript (front-end e back-end)
Frontend: React + Vite + Tailwind CSS + React Router + TanStack Query (apps/web)
Backend: Node.js + Express + Zod + Prisma + Swagger UI / OpenAPI (apps/api)
Banco de dados: MySQL 8
Autenticação: JWT + bcrypt
Testes: Vitest + Supertest
Modelagem: draw.io
Versionamento: Git / GitHub

🧱 Arquitetura

Monorepo (npm workspaces) com dois aplicativos:

apps/api — back-end em camadas (Clean Architecture simplificada):
  domain          → entidades, regras de negócio puras, erros e interfaces de repositório (sem framework)
  application     → casos de uso (um por funcionalidade do diagrama de casos de uso) e autorização por perfil
  infrastructure  → Prisma/MySQL, JWT, bcrypt, relógio, configuração (implementam as interfaces do domínio)
  presentation    → rotas Express, validação com Zod e tratamento de erros
  container.ts    → composition root (injeção de dependência manual)

apps/web — front-end organizado por funcionalidade (features/auth, agendamentos, fila, barbeiros, servicos, relatorios).

Decisões importantes:
- Dependências apontam para dentro (presentation/infrastructure → application → domain); os casos de uso são testados com repositórios em memória.
- Agendamento sem conflito: criação em transação com lock da linha do barbeiro (SELECT ... FOR UPDATE), evitando double-booking sob concorrência.
- Valores monetários trafegam em centavos (inteiros) e o valor do serviço é gravado no agendamento; o banco usa DECIMAL(8,2).
- Máquinas de estado no domínio: Agendamento (PENDENTE → CONFIRMADO → CONCLUIDO / CANCELADO) e Fila (AGUARDANDO → EM_ATENDIMENTO → ATENDIDO / DESISTIU).
- Autorização por perfil (CLIENTE, BARBEIRO, ADMINISTRADOR) na API; o front-end apenas esconde o que o usuário não pode usar.

▶️ Como executar localmente

**Pré-requisitos** (instale antes de começar):

| Ferramenta | Versão | Observação |
|---|---|---|
| Node.js | 20.19+ (ou 22.12+); testado com 20.19.5 | Exigência do Vite 8. Recomenda-se instalar via [nvm](https://github.com/nvm-sh/nvm): `nvm install 20 && nvm use 20` |
| npm | 10+ (já vem com o Node 20) | O projeto usa npm workspaces; não use yarn/pnpm |
| Docker + Docker Compose | Docker 24+ e Compose v2 (`docker compose`) | Sobe o MySQL 8.4. Se preferir, use um MySQL 8 próprio e ajuste o `DATABASE_URL` |
| Git | qualquer versão recente | Para clonar o repositório |

Portas livres necessárias: **3333** (API), **5173** (front-end) e **3307** (MySQL no Docker).

Confira o ambiente:

```bash
node -v             # v20.19.0 ou superior
npm -v              # 10 ou superior
docker --version
docker compose version
```

**Passo a passo:**

1. Clone o repositório e entre na pasta:

   ```bash
   git clone https://github.com/Rafael-Friedel-cad/barber-manager.git
   cd barber-manager
   ```

2. Instale as dependências (uma única vez, na raiz; instala API e front-end):

   ```bash
   npm install
   ```

3. Suba o banco MySQL (container `barber-manager-db`, porta 3307, banco `barber_manager`, usuário `root`, senha `root`) e aguarde ficar `healthy`:

   ```bash
   npm run db:up
   docker ps    # a coluna STATUS do barber-manager-db deve mostrar (healthy)
   ```

4. Crie os arquivos de variáveis de ambiente:

   ```bash
   cp apps/api/.env.example apps/api/.env
   cp apps/web/.env.example apps/web/.env
   ```

   Em `apps/api/.env`, troque o `JWT_SECRET` por qualquer texto com 32+ caracteres (a API não inicia com um segredo menor). Os demais valores padrão já funcionam com o Docker do passo 3:

   | Variável | Padrão | Descrição |
   |---|---|---|
   | `PORT` | `3333` | Porta da API |
   | `DATABASE_URL` | `mysql://root:root@localhost:3307/barber_manager` | Conexão com o MySQL |
   | `JWT_SECRET` | (obrigatório) | Segredo do token, mínimo de 32 caracteres |
   | `JWT_EXPIRES_IN` | `8h` | Validade do token |
   | `CORS_ORIGINS` | `http://localhost:5173` | Origens permitidas, separadas por vírgula |
   | `TZ_OFFSET_MINUTES` | `-180` | Fuso da barbearia em relação ao UTC (Brasília = -180) |

   Em `apps/web/.env`: `VITE_API_URL=http://localhost:3333` (URL da API).

5. Crie as tabelas e popule os dados de demonstração:

   ```bash
   npm run prisma:migrate    # aplica as migrations
   npm run prisma:seed       # cria usuários, barbeiros com horários e serviços
   ```

6. Inicie a API (terminal 1). Deve aparecer `BarberManager API ouvindo na porta 3333`:

   ```bash
   npm run dev:api
   ```

7. Inicie o front-end (terminal 2):

   ```bash
   npm run dev:web
   ```

8. Acesse:

   | O quê | URL |
   |---|---|
   | Aplicação (front-end) | http://localhost:5173 |
   | API | http://localhost:3333 |
   | Documentação Swagger (todas as rotas) | http://localhost:3333/docs |
   | Especificação OpenAPI (JSON) | http://localhost:3333/docs.json |
   | Health check | http://localhost:3333/health |

**Usuários de demonstração** (senha `senha12345`):

| Perfil | E-mail |
|---|---|
| Administrador | admin@barbermanager.com |
| Barbeiro | carlos@barbermanager.com ou rafael@barbermanager.com |
| Cliente | cliente@barbermanager.com |

**Testando as rotas no Swagger:** abra http://localhost:3333/docs, execute `POST /auth/login` com um dos usuários acima, copie o `token` da resposta, clique em **Authorize** (cadeado), cole o token e confirme. As rotas protegidas passam a funcionar; cada rota indica o perfil necessário. A especificação fica em `apps/api/src/presentation/http/openapi.ts`: ao criar ou alterar uma rota, atualize-a também.

**Outros comandos úteis** (na raiz):

| Comando | O que faz |
|---|---|
| `npm test` | Testes da API (Vitest + Supertest) |
| `npm run test -w @barber/web` | Testes do front-end |
| `npm run lint` | Verificação de tipos (API e front-end) |
| `npm run build` | Build de produção (API e front-end) |
| `npm run db:down` | Para o container do MySQL (os dados ficam no volume) |
| `docker compose down -v` | Para o MySQL **e apaga os dados** (volume) |

**Problemas comuns:**

- `Variáveis de ambiente inválidas` ao iniciar a API: falta criar `apps/api/.env` ou o `JWT_SECRET` tem menos de 32 caracteres.
- `Can't reach database server`: o MySQL ainda não está `healthy` ou não foi iniciado (`npm run db:up`); confirme a porta 3307 no `DATABASE_URL`.
- `port is already allocated` / `EADDRINUSE`: outra aplicação usa a porta 3307, 3333 ou 5173; pare-a ou troque a porta (`PORT` na API, `ports` no `docker-compose.yml`).
- Erro de versão do Node ao rodar o Vite: atualize para Node 20.19+ (`nvm install 20`).
- Erro de CORS no navegador: confirme que `CORS_ORIGINS` contém exatamente a URL do front-end.

Banco de dados: o esquema segue o "Modelo de Banco de Dados" do documento (tabelas usuario, barbeiro, servico, horario_trabalho, agendamento e fila_espera, em snake_case; barbeiro.id_barbeiro é PK e FK de usuario). Acréscimos em relação ao documento: usuario.ativo, agendamento.valor, fila_espera.id_servico e fila_espera.id_barbeiro. A conversão entre o banco (DECIMAL, TIME, dia_semana 1–7) e o domínio (centavos, minutos, dia 0–6) fica em infrastructure/prisma/mappers.ts.

Relatórios (administrador): atendimentos realizados, cancelamentos e ocupação por barbeiro (minutos agendados sobre o expediente do período).

☁️ Hospedagem sugerida

- Front-end: Vercel (Root Directory apps/web; variável VITE_API_URL apontando para a API).
- Back-end (Node): Render, Railway ou Fly.io (Root Directory apps/api; build: npm install && npm run build; start: npm run start:prod). A Vercel não é ideal para este back-end por ser um servidor Express de longa duração com pool de conexões.
- Banco MySQL: Railway, Aiven (plano gratuito) ou PlanetScale/TiDB Cloud. Use a URL fornecida em DATABASE_URL.
- Variáveis da API em produção: NODE_ENV=production, DATABASE_URL, JWT_SECRET (32+ caracteres aleatórios), CORS_ORIGINS (URL da Vercel) e TZ_OFFSET_MINUTES.

📐 Documentação

Os documentos e diagramas do projeto estão organizados no diretório docs/.

Documentação prevista

Termo de Abertura de Projeto/Software (TAP)

Diagrama de Casos de Uso

Diagrama de Atividades

Diagrama de Classes

Modelagem do Banco de Dados

Apresentação em PDF

🌿 Estratégia de Branches

O desenvolvimento será realizado utilizando Git e GitHub.

A branch principal será:

main

Cada integrante deverá possuir uma branch própria para desenvolvimento.

Exemplo:

main
├── rafael
└── filipe

As alterações deverão ser versionadas durante o desenvolvimento do projeto.

👨‍💻 Equipe
Integrante	Responsabilidades
Filipe Paiano	A definir
Membro 2	A definir
Membro 3	A definir

As responsabilidades serão definidas e atualizadas conforme a divisão das atividades do projeto.

📅 Macro-Cronograma
Período	Atividade
Quinzena 1	Definição do TAP e Diagrama de Casos de Uso
Quinzena 2	Diagrama de Atividades e Diagrama de Classes
Quinzena 3	Configuração do banco de dados e repositório
Quinzena 4	Desenvolvimento da interface e funcionalidades
Quinzena 5	Integração, testes e preparação da apresentação
📦 Entregáveis

O projeto deverá produzir os seguintes entregáveis:

TAP
Diagrama de Casos de Uso
Diagrama de Atividades
Diagrama de Classes
Modelagem do Banco de Dados
Sistema funcional
Apresentação em PDF
Repositório GitHub versionado
📖 Referências

A documentação acadêmica seguirá as orientações apresentadas pelo professor e as referências indicadas na avaliação.

TERRIBILI FILHO, Armando. Gerenciamento de projetos em 7 passos: viabilidade, planejamento e execução. 2. ed. Rio de Janeiro: Alta Books, 2025.
FOWLER, Martin. UML essencial. 3. ed. Porto Alegre: Bookman, 2011.
📌 Status

Em desenvolvimento — AV1

O projeto encontra-se na etapa de planejamento e documentação, com posterior implementação prevista para a AV2.


## Orientações Professor

# Avaliação de Aprendizagem — Fábrica de Software

## 📚 Informações da Disciplina

* **Disciplina:** Experiência Profissional - Fábrica de Software (190976)
* **Professor:** Everton Pereira da Cruz
* **Data máxima de entrega:** 02/09/2026
* **Data de apresentação:** 09/10/2026
* **Valor da avaliação:** 10,0 pontos
* **Peso:** 70%

## 👥 Equipe

A equipe deve ser formada por **2 ou 3 estudantes**.

### Integrantes

* **Estudante 1:** ______________________________________________
* **Estudante 2:** ______________________________________________
* **Estudante 3:** ______________________________________________

---

# 📋 Descrição da Avaliação

A avaliação AV1 consiste em **criar, documentar e apresentar um projeto de um sistema funcional**, responsável por gerenciar e processar informações relacionadas a uma necessidade real de determinado público.

### Exemplos de sistemas

* Sistema de frente de caixa (PDV);
* Sistema de gerenciamento de alunos;
* Sistema de gerenciamento de professores;
* Sistema de gerenciamento de disciplinas;
* Sistema de gerenciamento de cursos;
* Sistema de gerenciamento de aulas;
* Entre outros sistemas que atendam a uma necessidade real.

O sistema deverá ser estruturado utilizando:

* Classes;
* Interfaces;
* Enumerações, quando necessário;
* Interfaces gráficas;
* Banco de dados;
* Diagramas UML;
* Documentação técnica.

A implementação poderá ser realizada em qualquer linguagem de programação, como:

* Java;
* PHP;
* JavaScript;
* Python;
* Ou outra linguagem adequada.

> **Observação:** a implementação do sistema será avaliada na **AV2** e deverá estar disponível para testes nessa etapa.

---

# 🗄️ Persistência de Dados

O sistema deverá persistir suas informações (estados) em um banco de dados.

Podem ser utilizados bancos como:

* MySQL;
* Outro banco de dados adequado e disponibilizado remotamente.

---

# 📊 Critérios de Avaliação

A nota da equipe será composta pelos seguintes critérios:

| Critério                                    |     Peso |
| ------------------------------------------- | -------: |
| Termo de Abertura de Projeto/Software (TAP) |      10% |
| Diagrama de Casos de Uso                    |      30% |
| Diagrama de Atividades                      |      30% |
| Diagrama de Classes e Base de Dados         |      20% |
| Apresentação e questionamentos              |      10% |
| **Total**                                   | **100%** |

---

# 📄 1. Termo de Abertura de Projeto/Software (TAP)

O TAP corresponde a **10% da avaliação** e deverá conter os seguintes elementos:

### 1.1 Título do Software

O título deve apresentar, de forma sucinta, o nome do software e fornecer um entendimento básico sobre sua finalidade.

### 1.2 Patrocinador (Sponsor)

Identificar o patrocinador do software, ou seja, aquele que apoia financeira e/ou politicamente (por meio de poder ou influência) a realização do projeto.

### 1.3 Justificativa

Apresentar:

* A situação atual;
* Os problemas existentes;
* A necessidade de execução do software.

A justificativa deve demonstrar a razão pela qual o projeto deve ser desenvolvido.

### 1.4 Objetivo Geral

Descrever o objetivo geral esperado com o desenvolvimento do software.

### 1.5 Objetivos Específicos

Definir as metas parciais que deverão ser alcançadas durante o desenvolvimento do software.

### 1.6 Benefícios

Apresentar os benefícios proporcionados pelo software, considerando:

* Benefícios de curto prazo;
* Benefícios de médio prazo;
* Benefícios quantificáveis, sempre que possível;
* Benefícios intangíveis.

### 1.7 Descrição do Software

Realizar uma breve descrição do sistema, apresentando suas principais funcionalidades e sua finalidade.

### 1.8 Stakeholders

Identificar os principais interessados e envolvidos no projeto, tais como:

* Clientes;
* Usuários;
* Parceiros de negócio;
* Fornecedores;
* Mídia;
* Governo;
* Outros envolvidos relevantes.

### 1.9 Premissas

Registrar as informações que serão consideradas como **verdadeiras** para o planejamento do projeto.

### 1.10 Restrições

Identificar possíveis limitações relacionadas a:

* Recursos financeiros;
* Prazos;
* Recursos humanos;
* Especializações necessárias;
* Quantidade de pessoas;
* Logística;
* Materiais;
* Outros recursos necessários.

### 1.11 Estimativa de Investimentos

Apresentar uma estimativa dos investimentos necessários para o projeto, mesmo que possua baixo nível de precisão.

Recomenda-se utilizar **3 ou 4 grupos principais**, apresentando o total estimado.

### 1.12 Estimativa de Prazo

Apresentar uma estimativa de prazo para conclusão dos objetivos definidos, podendo utilizar meses como unidade de medida.

### 1.13 Fatores Críticos de Sucesso (FCS)

Identificar os fatores indispensáveis para que o projeto tenha sucesso.

Podem incluir:

* Recursos financeiros;
* Conhecimento técnico;
* Recursos humanos;
* Infraestrutura;
* Tecnologia;
* Entre outros.

### 1.14 Principais Riscos e Oportunidades

Identificar:

**Riscos**

* Ameaças que podem impactar negativamente o projeto;
* Problemas técnicos;
* Restrições de recursos;
* Atrasos;
* Outros fatores de impacto negativo.

**Oportunidades**

* Fatores que podem impactar positivamente o projeto;
* Melhorias de processo;
* Possibilidades de expansão;
* Redução de custos;
* Outras oportunidades identificadas.

### 1.15 Macro-Cronograma

Apresentar as principais entregas do projeto e a estimativa de quando cada uma será realizada.

> **Importante:** o macro-cronograma não deve apresentar datas específicas. Deve utilizar uma numeração sequencial relacionada ao início do projeto.

Exemplo:

| Entrega                    | Período     |
| -------------------------- | ----------- |
| Levantamento de requisitos | Quinzena 1  |
| Modelagem inicial          | Quinzena 3  |
| Diagramas UML              | Quinzena 5  |
| Desenvolvimento inicial    | Quinzena 7  |
| Testes                     | Quinzena 9  |
| Apresentação               | Quinzena 10 |

---

# 🔵 2. Diagrama de Casos de Uso

**Peso: 30%**

O sistema deverá ser descrito por meio de um **Diagrama de Casos de Uso**, representando as funcionalidades do sistema e suas interações com os atores.

O diagrama deverá:

* Representar os principais atores;
* Representar as funcionalidades do sistema;
* Demonstrar as interações entre atores e funcionalidades;
* Estar relacionado aos requisitos e ao funcionamento esperado do sistema.

---

# 🟢 3. Diagrama de Atividades

**Peso: 30%**

O sistema deverá ser descrito por meio de **Diagramas de Atividades**, representando os fluxos das principais funcionalidades.

Os diagramas devem demonstrar, quando aplicável:

* Início do processo;
* Atividades;
* Decisões;
* Fluxos alternativos;
* Processamentos;
* Encerramento do processo.

---

# 🟠 4. Diagrama de Classes e Base de Dados

**Peso: 20%**

Deverá ser elaborado um **Diagrama de Classes**, representando a estrutura do sistema.

O diagrama poderá conter:

* Classes;
* Atributos;
* Métodos;
* Relacionamentos;
* Interfaces;
* Herança;
* Enumerações;
* Outras estruturas necessárias.

Também deverá ser apresentada a estrutura da **base de dados** utilizada pelo sistema.

---

# 🎨 Ferramenta para os Diagramas

Os diagramas que compõem e gerenciam as funcionalidades do sistema deverão ser criados utilizando o software gratuito **draw.io**.

* [draw.io / diagrams.net](https://app.diagrams.net/)

O software possui:

* Versão online;
* Versão desktop.

Todos os diagramas também deverão ser **versionados no GitHub**.

---

# 🐙 Versionamento com GitHub

O projeto deverá ser hospedado em um **repositório privado no GitHub**, com permissão de acesso para o docente.

Cada membro da equipe deverá possuir:

* Sua própria conta no GitHub;
* Uma conta adicional destinada ao projeto, conforme orientação da avaliação.

## Branches

O repositório deverá possuir, no mínimo:

* `main`;
* Um branch para cada estudante da equipe.

### Exemplo

```text
main
├── estudante-1
├── estudante-2
└── estudante-3
```

Cada membro deverá utilizar seu branch para realizar o versionamento das atividades do projeto.

O GitHub deverá ser utilizado para facilitar o desenvolvimento descentralizado da documentação e do projeto.

> **Para a entrega:** informar apenas o GitHub do projeto da equipe. O docente irá navegar pelos branches dos membros da equipe.

---

# 📝 Trabalho Escrito

O trabalho escrito deverá contemplar os itens:

* Termo de Abertura de Projeto/Software (TAP);
* Diagrama de Casos de Uso;
* Diagrama de Atividades;
* Diagrama de Classes;
* Base de dados.

O documento deverá ser elaborado utilizando:

* **Microsoft Word**, com extensão `.doc`; ou
* **LibreOffice Writer**, com extensão `.odt`.

O trabalho deverá seguir as **normas ABNT para trabalhos acadêmicos**.

Posteriormente, o documento deverá ser anexado à produção acadêmica.

---

# 📦 Entrega

O trabalho completo deverá ser compactado e enviado pela produção acadêmica.

### Conteúdo da entrega

O arquivo compactado deverá conter:

* Trabalho escrito;
* TAP;
* Diagramas desenvolvidos no draw.io;
* Apresentação;
* Outros arquivos necessários à documentação do projeto.

A entrega deverá ser realizada por **apenas um estudante da equipe**.

Na produção acadêmica, deverão ser informados:

* Nome completo do estudante responsável pela entrega;
* Nome completo dos demais integrantes;
* Turmas dos integrantes.

---

# 🎤 Apresentação

A equipe deverá preparar uma apresentação utilizando:

* Microsoft PowerPoint; ou
* LibreOffice Impress.

Após a elaboração, a apresentação deverá ser convertida para **PDF**.

A apresentação deverá:

* Descrever o sistema;
* Apresentar suas funcionalidades;
* Demonstrar as telas do sistema;
* Utilizar prints das telas durante a execução.

O PDF da apresentação deverá ser compactado em formato `.zip` e enviado pela produção acadêmica, utilizando o **nome completo do estudante** no arquivo.

---

# 🖼️ Otimização das Imagens

> **IMPORTANTE**

As imagens utilizadas na documentação e apresentação deverão ser trabalhadas no **Microsoft Paint**, reduzindo seu tamanho para evitar arquivos excessivamente grandes.

O arquivo `.zip` final deverá respeitar o limite de:

**10 MB**

estabelecido pela produção acadêmica.

---

# 👨‍💻 Participação Individual

> **IMPORTANTE**

Haverá **questões individuais** para os participantes da equipe.

Cada estudante deverá demonstrar conhecimento sobre o desenvolvimento realizado pela equipe, não sendo suficiente que apenas um integrante conheça o projeto.

A nota final da apresentação será obtida a partir da **média das notas individuais dos estudantes** durante a apresentação e questionamentos.

---

# 🧩 Responsabilidades da Equipe

A documentação deverá deixar claro **qual membro da equipe será responsável por cada atividade de implementação**.

Exemplo:

| Atividade      | Responsável |
| -------------- | ----------- |
| Backend        | Estudante 1 |
| Frontend       | Estudante 2 |
| Banco de dados | Estudante 3 |
| Documentação   | Estudante 1 |
| Diagramas UML  | Estudante 2 |
| Testes         | Estudante 3 |

A divisão pode ser adaptada conforme as necessidades do projeto.

---

# 🚀 Relação com a AV2

A documentação UML possui importância fundamental para a continuidade do projeto.

O desenvolvimento da aplicação na **AV2** deverá partir da documentação produzida nesta avaliação.

Por se tratar de um trabalho em equipe, a documentação deverá permitir:

* Compreender o funcionamento do sistema;
* Facilitar o desenvolvimento da aplicação;
* Organizar as responsabilidades;
* Definir claramente as atividades de implementação;
* Servir como base para a concretização do software.

---

# 📚 Referências Indicadas na Avaliação

### Gerenciamento de Projetos

> TERRIBILI FILHO, Armando. *Gerenciamento de projetos em 7 passos: viabilidade, planejamento e execução*. 2. ed. Rio de Janeiro: Editora Alta Books, 2025. p. 20.

### UML — Casos de Uso

> FOWLER, Martin. *UML essencial*. 3. ed. Porto Alegre: Bookman, 2011. p. 106.

### UML — Atividades

> FOWLER, Martin. *UML essencial*. 3. ed. Porto Alegre: Bookman, 2011. p. 119.

### UML — Classes

> FOWLER, Martin. *UML essencial*. 3. ed. Porto Alegre: Bookman, 2011. p. 77.

---

# 💭 Mensagem para Reflexão

> “Tudo o que é possível de ser imaginado é uma imagem da verdade”.
>
> **William Blake**

---

# 💬 Dúvidas

Dúvidas relacionadas ao desenvolvimento do trabalho poderão ser esclarecidas com o professor ao longo das aulas.
