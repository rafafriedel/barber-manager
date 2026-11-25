import { PrismaClient } from '@prisma/client';
import bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

/** Colunas TIME: Date em 1970-01-01 (UTC). */
const hora = (h: number) => new Date(Date.UTC(1970, 0, 1, h));

const SENHA_PADRAO = process.env.SEED_PASSWORD ?? 'senha12345';

async function upsertUsuario(nome: string, email: string, perfil: 'ADMINISTRADOR' | 'BARBEIRO' | 'CLIENTE', telefone: string) {
  const senhaHash = await bcrypt.hash(SENHA_PADRAO, 10);
  return prisma.usuario.upsert({
    where: { email },
    update: {},
    create: { nome, email, perfil, telefone, senhaHash },
  });
}

async function main() {
  await upsertUsuario('Administrador', 'admin@barbermanager.com', 'ADMINISTRADOR', '(11) 90000-0000');
  await upsertUsuario('Cliente Demo', 'cliente@barbermanager.com', 'CLIENTE', '(11) 98888-0000');

  const barbeiros = [
    { nome: 'Carlos Silva', email: 'carlos@barbermanager.com', especialidade: 'Cortes clássicos', comissao: 40 },
    { nome: 'Rafael Souza', email: 'rafael@barbermanager.com', especialidade: 'Barba e degradê', comissao: 45 },
  ];

  for (const b of barbeiros) {
    const usuario = await upsertUsuario(b.nome, b.email, 'BARBEIRO', '(11) 97777-0000');
    const existente = await prisma.barbeiro.findUnique({ where: { id: usuario.id } });
    if (existente) continue;
    await prisma.barbeiro.create({
      data: {
        id: usuario.id,
        especialidade: b.especialidade,
        comissaoPercentual: b.comissao,
        // Segunda (1) a sábado (6), 09:00–12:00 e 13:00–18:00
        horarios: {
          create: [1, 2, 3, 4, 5, 6].flatMap((diaSemana) => [
            { diaSemana, horaInicio: hora(9), horaFim: hora(12) },
            { diaSemana, horaInicio: hora(13), horaFim: hora(18) },
          ]),
        },
      },
    });
  }

  if ((await prisma.servico.count()) === 0) {
    await prisma.servico.createMany({
      data: [
        { nome: 'Corte masculino', duracaoMinutos: 30, preco: 45 },
        { nome: 'Barba', duracaoMinutos: 30, preco: 30 },
        { nome: 'Corte + Barba', duracaoMinutos: 60, preco: 70 },
        { nome: 'Sobrancelha', duracaoMinutos: 30, preco: 15 },
      ],
    });
  }

  console.log(`Seed concluído. Senha dos usuários de demonstração: ${SENHA_PADRAO}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
