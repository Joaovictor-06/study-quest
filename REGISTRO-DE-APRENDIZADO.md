# Study Quest — Registro de aprendizado

Atualizado em: 27/12/2026

> Como usar: leia "Onde paramos" para retomar. Os outros três tópicos
> (desenvolvemos / aprendi / preciso revisar) são atualizados a cada etapa.

## Onde paramos

- Falta o formulário de edição dentro do componente EditarSessao (app/dashboard/editar-sessao.tsx) e o botão "Editar" no histórico.
- Depois: excluir sessão, tela de conquistas e testar o cronômetro.
 
---

## 1. O que desenvolvemos

**Base**
- Projeto Next.js 16 (TypeScript) com banco PostgreSQL no Neon, acessado pelo Prisma 7.
- Login por e-mail e senha com Better Auth (senha guardada em hash).
- Telas: início, cadastro, entrar e dashboard, com tema escuro (variáveis CSS em `app/globals.css`).

**Banco de dados (`prisma/schema.prisma`)**
- Tabelas: usuário, disciplinas, sessões, conquistas, usuário-conquistas e as tabelas internas do login.
- Catálogo de 11 conquistas carregado pelo `prisma/seed.ts`.

**Regras do jogo (`lib/`, funções puras, testadas)**
- `xp.ts`: XP do dia por faixas (100% até 3 h, 50% de 3 a 5 h, 25% acima), nível, título, progresso, `xpDaSessao`, `xpDaEdicao`.
- `conquistas.ts`: estatísticas do histórico e quais conquistas foram merecidas.
- `sessao-regras.ts`: validação do registro manual e da edição.
- `datas.ts`, `texto.ts`: "hoje" no fuso do usuário, normalização de nomes, formatação.
- `cronometro-regras.ts`: tempo estudado sem as pausas, limite de 4 h.

**Funcionalidades**
- Registro manual de sessão, com XP, nível e conquistas calculados no servidor (`lib/estudo.ts` + `app/dashboard/actions.ts`).
- Dashboard com nível, barra de XP, totais e histórico das últimas sessões.
- Cronômetro com iniciar, pausar, retomar e finalizar.
- Edição de sessão manual (parte do banco já escrita).

- Edição de sessão: validação, função do banco e Server Action prontas; componente EditarSessao em andamento.
- Projeto publicado no GitHub (repositório privado).

---

## 2. O que aprendi

- **Cliente x servidor:** a tela só mostra e envia dados. XP, nível e conquistas são calculados no servidor, porque o navegador pode ser manipulado.
- **ORM (Prisma):** escreve-se `prisma.sessao.findMany(...)` e ele gera o SQL.
- **Dado derivado:** XP total e nível não são guardados, são calculados das sessões. Assim nunca ficam diferentes do histórico (por isso o nível pode cair).
- **Função pura:** recebe valores e devolve valores, sem banco. Fácil de testar e de reusar.
- **Transação:** grava tudo ou nada. Evita sessão gravada sem as conquistas.
- **Exclusão lógica:** a sessão ganha `excluidoEm` em vez de ser apagada.
- **Regra de XP por dia:** o XP vem do total de minutos do dia. Editar recalcula, nunca incrementa.
- **Validação só do que mudou:** na edição, a regra da data só vale se a data foi alterada.
- **Segurança de acesso:** buscar sempre filtrando por `usuarioId` para ninguém mexer na sessão de outro.
- **Server Action:** função do servidor chamada por um formulário.
- **`Suspense` no Next.js 16:** o que lê dados do usuário logado fica dentro de `<Suspense>`.


- Git e GitHub: commit, push e a rotina add/commit/push.
- .gitignore: por que .env nunca vai para o repositório.
- Componente e props; estado com useState; retorno antecipado em componentes.
- Erros do TypeScript: valor que pode ser null e como estreitá-lo com um if.


---

## 3. O que preciso revisar

- Como a Server Action recebe o `FormData` e devolve estado (`useActionState`).
- Para que servem `"use client"` e `"use server"`.
- Sintaxe do TypeScript: tipos, `type`, `|` (união), `?` (opcional), `Promise<...>`.
- `async`/`await`: o que significa esperar o banco.
- Spread (`{ ...nova, dataEstudo: ... }`) e `.map`, `.filter`, `.reduce`.
- Leitura do SQL gerado em `prisma/migrations/.../migration.sql`.
- Diferença entre conexão direta e com pooler no Neon (para o deploy).
- Variáveis de ambiente (`.env`) e por que segredos não vão para o Git.
