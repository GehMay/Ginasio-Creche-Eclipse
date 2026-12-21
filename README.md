# Ginásio & Creche Eclipse

Sistema web de um ginásio e creche de criaturas na fictícia Vila Lunária, **inspirado** nos jogos e na série Pokémon. Usa a PokeAPI de verdade para buscar espécies, mas o resto (tipos, ilustrações, regras, nomes de lugares) é original.

![Início](docs/prints/01-inicio.jpg)

## O que é

É o site que um estabelecimento daquele mundo teria. A Líder Selene administra o ginásio e a creche. As duas partes se influenciam: um Pokémon hospedado não pode lutar, a estadia faz ele ganhar níveis e quem vence o ginásio ganha desconto na creche.

## O que eu quero fazer

Um sistema em que o treinador cria uma conta, monta o time buscando Pokémon reais na PokeAPI, reserva estadias na creche, acompanha o diário do Pokémon, agenda desafios contra a Líder e conquista a Insígnia Eclipse. A Líder e a equipe cuidam de tudo por um painel próprio.

## O que eu quero aprender

- Consumir uma API externa (PokeAPI) e guardar o resultado em cache
- Reservas por período, sem datas sobrepostas e com limite de vagas
- Status com transições permitidas (ex.: só faz check-out quem fez check-in)
- Regras de negócio que ligam um módulo ao outro
- Transações no banco de dados
- Agenda de horários sem conflito
- Ranking com consultas SQL agregadas

Base: React, Node.js puro, PostgreSQL (Supabase) e deploy no Render.

## Telas

| Meu Time | Creche | Desafios |
|---|---|---|
| ![](docs/prints/03-meu-time.jpg) | ![](docs/prints/04-creche.jpg) | ![](docs/prints/06-desafios.jpg) |
| Ranking | Tipos originais | Painel da equipe |
| ![](docs/prints/07-ranking.jpg) | ![](docs/prints/08-tipos.jpg) | ![](docs/prints/09-painel.jpg) |

Tema claro, celular e outras telas: pasta `docs/prints/`. Os prints usam dados de demonstração.

## Como rodar

Requisitos: Node 22+ e PostgreSQL 14+ (com extensão `btree_gist`, disponível no Supabase).

```bash
cp .env.example .env     # preencha DATABASE_URL e SESSION_SECRET
npm install
npm run migrate          # cria as tabelas (idempotente)
npm run build            # gera o front-end em dist/
npm start                # http://localhost:3000
```

Desenvolvimento: `npm run dev:server` e, em outro terminal, `npm run dev:web` (Vite com proxy para `/api`).

Testes (usam um PostgreSQL real e uma PokeAPI falsa): `DATABASE_URL=postgresql://... npm test`

## Deploy (Supabase + Render)

1. Supabase: crie o projeto e copie a *connection string* (Project Settings > Database).
2. Render: *New > Blueprint* apontando para este repositório (`render.yaml`).
3. Defina `DATABASE_URL`, `LIDER_EMAIL` e `LIDER_SENHA`. `SESSION_SECRET` é gerado sozinho.
4. O servidor aplica o schema ao iniciar e cria a conta da Líder. Health check: `/saude`.

## Arquitetura

- **Back-end:** Node.js puro (`node:http`), sem Express. Roteador e autenticação próprios (scrypt para senhas, token assinado com HMAC-SHA256, limite de tentativas de login, cabeçalhos de segurança com CSP).
- **Banco:** PostgreSQL. Uma restrição `EXCLUDE` (gist) impede reservas sobrepostas da mesma criatura; um índice único parcial impede dois desafios no mesmo horário; `pg_advisory_xact_lock` serializa reservas e desafios para respeitar a capacidade sob concorrência.
- **Nomes originais:** a PokeAPI fornece número, habitat e cor. O nome exibido é gerado a partir do número (`server/rules/nomes.js`), sem usar o nome oficial.
- **PokeAPI:** lista de nomes em cache por 7 dias (autocomplete) e detalhe da espécie por 30 dias, com uso do cache antigo se a API falhar.
- **Front-end:** React 18, react-router, Vite. Criaturas são SVGs originais, coloridos pelo tipo.

## Regras principais

- Diária de 40 luas. Insígnia Eclipse: -20%. Estadia de 7+ noites: -10%. Teto de desconto: 30%. Máximo de 30 noites.
- 5 vagas por dia. Estados: pendente, aprovada, em estadia, finalizada (ou recusada/cancelada).
- Criatura hospedada não luta; criatura com desafio marcado não pode ser reservada.
- Cada noite cumprida dá 1 nível (máx. 10 por estadia). Time de até 6 criaturas.
- Líder atende de terça a sábado, das 14h às 17h (UTC-3). Só a Líder registra resultado; vencer concede a Insígnia uma vez.

## Tipos originais

Sete tipos próprios (Lunar, Penumbra, Névoa, Cristal, Raiz, Maré, Engrenagem), derivados do *habitat* (ou da cor) da espécie na PokeAPI. Detalhes em `docs/sistema-de-tipos-original.pdf`.

## Limitações conhecidas

- O limitador de tentativas de login fica na memória (zera ao reiniciar e não vale entre várias instâncias).
- O token fica no `localStorage` (simples, porém exposto a XSS; a CSP reduz o risco).
- O equilíbrio dos tipos não foi testado com jogadores.
- O deploy real no Render/Supabase não foi executado pelo autor do código gerado em ambiente isolado.

## Lista de tarefas

### Fase 0: Base (reaproveitando o projeto Pandora)
- [x] Criar o repositório com o servidor, a autenticação e o esqueleto React
- [x] Criar o banco no Supabase
- [x] Cadastro, login, perfil e tema novo
- [x] Primeiro deploy no Render (configuração pronta em `render.yaml`; o deploy em si precisa das suas contas)

### Fase 1: Meu Time e PokeAPI
- [x] Busca de espécies com cache
- [x] Página "Meu Time" com cartões
- [x] Autocomplete e selos de tipo traduzidos

### Fase 2: Creche
- [x] Regras de valor e de status, com testes
- [x] Reservas com verificação de datas e vagas
- [x] Painel para aprovar, recusar, check-in e check-out
- [x] Diário e página da estadia
- [x] Calendário de ocupação

### Fase 3: Desafios
- [x] Horários disponíveis da Líder
- [x] Agendamento com validações (Pokémon na creche não luta)
- [x] Resultado, insígnia e desconto na creche

### Fase 4: Ranking e acabamento
- [x] Ranking público
- [x] Resumo de números no painel
- [x] Efeitos visuais, modo escuro e responsividade
- [x] README completo com prints

---

Projeto de fã, sem fins comerciais, criado para estudo. Pokémon e todos os nomes relacionados são marcas de seus respectivos donos. Unofficial fan project for study purposes, not affiliated with, sponsored or endorsed by The Pokémon Company, Nintendo, Game Freak or Creatures. All illustrations are original. A licença MIT vale apenas para o código e o conteúdo criados por mim.
