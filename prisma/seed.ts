// Carrega o catálogo de conquistas no banco.
// Pode rodar quantas vezes quiser: usa "upsert" (atualiza se já existe,
// cria se não existe), então nunca duplica nada.
//
// Como rodar:  npx prisma db seed

import "dotenv/config";
import { PrismaClient } from "../app/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! });
const prisma = new PrismaClient({ adapter });

// valorCriterio: o que cada tipo de critério significa
//  - SESSOES_VALIDAS:   quantidade de sessões válidas (>= 5 min)
//  - MINUTOS_EM_UM_DIA: minutos somados em um único dia
//  - TEMPO_ACUMULADO:   minutos acumulados no total
//  - DIAS_ESTUDADOS:    quantidade de dias diferentes com estudo (>= 10 min no dia)
//  - RETORNO_ESTUDO:    dias parado antes de voltar (3 = voltar 4+ dias depois)
//
// icone: chave da forma geométrica em SVG (o desenho vem na fase de design).
const conquistas = [
  // ----- Início -----
  {
    chave: "primeiro_passo",
    nome: "Primeiro Passo",
    descricao: "Registre sua primeira sessão de estudos.",
    categoria: "INICIO",
    raridade: "COMUM",
    xp: 20,
    icone: "hexagono",
    tipoCriterio: "SESSOES_VALIDAS",
    valorCriterio: 1,
  },
  {
    chave: "pequeno_comeco",
    nome: "Pequeno Começo",
    descricao: "Estude pelo menos 15 minutos em um dia.",
    categoria: "INICIO",
    raridade: "COMUM",
    xp: 20,
    icone: "circulo",
    tipoCriterio: "MINUTOS_EM_UM_DIA",
    valorCriterio: 15,
  },
  {
    chave: "primeira_hora",
    nome: "Primeira Hora",
    descricao: "Acumule 1 hora de estudos.",
    categoria: "INICIO",
    raridade: "COMUM",
    xp: 30,
    icone: "losango",
    tipoCriterio: "TEMPO_ACUMULADO",
    valorCriterio: 60,
  },

  // ----- Consistência -----
  {
    chave: "criando_o_habito",
    nome: "Criando o Hábito",
    descricao: "Estude em 3 dias diferentes.",
    categoria: "CONSISTENCIA",
    raridade: "COMUM",
    xp: 50,
    icone: "escudo",
    tipoCriterio: "DIAS_ESTUDADOS",
    valorCriterio: 3,
  },
  {
    chave: "uma_semana_de_evolucao",
    nome: "Uma Semana de Evolução",
    descricao: "Estude em 7 dias diferentes.",
    categoria: "CONSISTENCIA",
    raridade: "INCOMUM",
    xp: 120,
    icone: "escudo-estrela",
    tipoCriterio: "DIAS_ESTUDADOS",
    valorCriterio: 7,
  },
  {
    chave: "de_volta_a_jornada",
    nome: "De Volta à Jornada",
    descricao: "Volte a estudar depois de 3 dias ou mais parado.",
    categoria: "CONSISTENCIA",
    raridade: "INCOMUM",
    xp: 60,
    icone: "seta-circular",
    tipoCriterio: "RETORNO_ESTUDO",
    valorCriterio: 3,
  },
  {
    chave: "rotina_formada",
    nome: "Rotina Formada",
    descricao: "Complete 15 sessões de estudo.",
    categoria: "CONSISTENCIA",
    raridade: "INCOMUM",
    xp: 80,
    icone: "triangulo",
    tipoCriterio: "SESSOES_VALIDAS",
    valorCriterio: 15,
  },

  // ----- Dedicação -----
  {
    chave: "aprendiz_dedicado",
    nome: "Aprendiz Dedicado",
    descricao: "Acumule 5 horas de estudos.",
    categoria: "DEDICACAO",
    raridade: "INCOMUM",
    xp: 100,
    icone: "estrela",
    tipoCriterio: "TEMPO_ACUMULADO",
    valorCriterio: 300,
  },
  {
    chave: "foco_total",
    nome: "Foco Total",
    descricao: "Acumule 10 horas de estudos.",
    categoria: "DEDICACAO",
    raridade: "RARA",
    xp: 200,
    icone: "alvo",
    tipoCriterio: "TEMPO_ACUMULADO",
    valorCriterio: 600,
  },
  {
    chave: "evolucao_constante",
    nome: "Evolução Constante",
    descricao: "Acumule 15 horas de estudos.",
    categoria: "DEDICACAO",
    raridade: "RARA",
    xp: 300,
    icone: "chevron-triplo",
    tipoCriterio: "TEMPO_ACUMULADO",
    valorCriterio: 900,
  },
  {
    chave: "determinacao",
    nome: "Determinação",
    descricao: "Acumule 30 horas de estudos.",
    categoria: "DEDICACAO",
    raridade: "EPICA",
    xp: 600,
    icone: "coroa",
    tipoCriterio: "TEMPO_ACUMULADO",
    valorCriterio: 1800,
  },
] as const;

async function main() {
  for (const c of conquistas) {
    await prisma.conquista.upsert({
      where: { chave: c.chave },
      update: {
        nome: c.nome,
        descricao: c.descricao,
        categoria: c.categoria,
        raridade: c.raridade,
        xp: c.xp,
        icone: c.icone,
        tipoCriterio: c.tipoCriterio,
        valorCriterio: c.valorCriterio,
      },
      create: { ...c },
    });
  }
  const total = await prisma.conquista.count();
  const xpTotal = conquistas.reduce((soma, c) => soma + c.xp, 0);
  console.log(`Catálogo carregado: ${total} conquistas (${xpTotal} XP no total).`);
}

main()
  .catch((erro) => {
    console.error(erro);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
