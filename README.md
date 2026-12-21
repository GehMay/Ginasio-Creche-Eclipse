# Ginásio & Creche Eclipse

Projeto de estudo: um site de ginásio e creche de criaturas na fictícia **Vila Lunária**, onde a Líder **Selene** cuida de tudo. O jogador captura **lumis** num minigame, registra o que encontra no **Lumidex**, monta um time, reserva estadias na creche, desafia a Líder, conquista a **Insígnia Eclipse** e descobre uma história de lendas e mistérios.

É **inspirado** nos jogos e na série Pokémon e usa a **PokeAPI** de verdade, mas é um projeto de fã, sem fins lucrativos, e **não é afiliado** a The Pokémon Company, Nintendo, Game Freak ou Creatures.

![Início](docs/prints/01-inicio.jpg)

## Por que existem tantas diferenças em relação a Pokémon

A ideia nasceu como "um ginásio Pokémon com creche". Durante o desenvolvimento, decidi me afastar do material protegido, porque a empresa é conhecida por defender suas marcas e eu quero poder mostrar o projeto publicamente. O que mudou e por quê:

| Elemento | Em Pokémon | Neste projeto | Motivo |
|---|---|---|---|
| Nome das criaturas | Pokémon | **Lumis** | A palavra "Pokémon" é marca registrada. |
| Nomes das espécies | Nomes oficiais | **Nomes originais** gerados a partir do número (`server/rules/nomes.js`) | Os nomes são marcas. Os 1025 nomes são únicos e conferi que nenhum coincide com um oficial. |
| Ilustrações | Arte oficial | **SVGs originais** gerados por semente: corpo, orelhas, cauda, olhos, boca e marcas variam por espécie | A arte oficial é protegida por direitos autorais. |
| Tipos | 18 tipos oficiais | **7 tipos originais**: Lunar, Penumbra, Névoa, Cristal, Raiz, Maré, Engrenagem | O sistema de tipos é identidade do jogo. Detalhes em `docs/sistema-de-tipos-original.pdf`. |
| Ginásio e insígnias | Oito insígnias, vários líderes | **Uma Líder** e **uma insígnia** (Eclipse) | Evita a estrutura copiada da série. |
| Lugares e história | Regiões oficiais | **Vila Lunária** e lendas próprias | Texto e cenário originais. |
| Raridades | Lendários e míticos oficiais | Cinco faixas próprias, com os "divinos" escolhidos por mim | A PokeAPI não tem categoria "divino": é uma decisão de design do projeto. |

### O que ainda é inspirado (e eu não escondo)

- A **estrutura geral**: capturar criaturas, ter um time, enfrentar um líder de ginásio, ganhar uma insígnia, ter uma enciclopédia que começa em silhueta.
- A **PokeAPI** como fonte de dados: ela fornece o **número**, o **habitat**, a **cor**, a **taxa de captura** e se a espécie é **lendária** ou **mítica**. É a partir disso que o projeto calcula tipo e raridade. O nome oficial não é exibido nem guardado.
- Os **números das espécies** acompanham os da PokeAPI (por exemplo, o lumi Nº 092 corresponde à espécie 92 da API).

Isso reduz bastante o risco, mas **não é uma garantia jurídica**. Não uso a arte oficial, e não recomendo usar. O aviso de fã em português e inglês fica no rodapé do site, no vídeo e aqui.

## O que o projeto faz

| Área | O que o jogador faz |
|---|---|
| **Capturar** | Gasta energia lunar para procurar um lumi selvagem e lança orbes num minigame de precisão (anel que encaixa no alvo). 3 orbes por encontro. |
| **Lumidex** | Vê o registro de todas as espécies: silhueta (nunca viu), cinza (viu e não capturou), colorido (capturou). |
| **Meu Time** | Escala até 6 lumis, **só entre os que já capturou**, uma cópia por captura. |
| **Creche** | Reserva estadias por período, com calendário de ocupação, orçamento, diário e níveis ganhos por noite. |
| **Desafios** | Agenda um combate com a Líder em horários livres. Quem vence ganha a Insígnia Eclipse e 20% de desconto na creche. |
| **Lendas** | Lê capítulos de uma história com lendas e mistérios que se abrem conforme o progresso. |
| **Ranking** | Classificação pública de treinadores. |
| **Painel** | A equipe aprova reservas e faz check-in/out. A Líder também registra resultados, gera horários e **concede lumis especiais**. |

### Raridades

| Raridade | Como se obtém | Como é definida |
|---|---|---|
| Comum | Aparece no campo (chance base de captura 85%) | Taxa de captura da PokeAPI de 100 ou mais |
| Raro | Aparece no campo, menos vezes (chance base 50%) | Taxa de captura abaixo de 100 |
| Mítico | **Só a Líder concede** | `is_mythical` da PokeAPI |
| Lendário | **Só a Líder concede** | `is_legendary` da PokeAPI |
| Divino | **Só a Líder concede** | Lista curta definida no projeto |

A chance de cada orbe é a chance base da raridade multiplicada por um fator entre 0,35 e 1, que depende da precisão do lançamento. Míticos, lendários e divinos têm chance zero: não se capturam. Cada concessão da Líder exige um motivo e fica registrada.

### Energia lunar

8 pontos no máximo; cada busca gasta 1 e cada ponto volta em 5 minutos (regeneração calculada na hora, sem tarefa em segundo plano).

### Lendas e mistérios

15 capítulos, com lendas dos sete fragmentos da lua, a história de Selene e mistérios abertos (o diário rasgado, a torre sem porta, os que não se capturam, o eclipse total). Cada capítulo abre por uma condição: número de espécies capturadas, ter capturado um tipo específico, concluir uma estadia, conquistar a Insígnia, receber um lumi especial. O texto dos capítulos trancados nunca é enviado ao navegador.

## Telas

| Campo (encontro) | Lumidex | Lendas |
|---|---|---|
| ![](docs/prints/02b-encontro.jpg) | ![](docs/prints/03a-lumidex.jpg) | ![](docs/prints/06-lendas.jpg) |
| Meu Time | Creche | Desafios |
| ![](docs/prints/03-meu-time.jpg) | ![](docs/prints/04-creche.jpg) | ![](docs/prints/06-desafios.jpg) |
| Tipos originais | Ranking | Painel da Líder (conceder) |
| ![](docs/prints/08-tipos.jpg) | ![](docs/prints/07-ranking.jpg) | ![](docs/prints/09c-painel-conceder.jpg) |

Tema claro, celular e outras telas: pasta `docs/prints/`. Os prints usam dados de demonstração.

## Stack e arquitetura

- **Back-end:** Node.js 22 puro (`node:http`), sem Express. Roteador e autenticação próprios: senhas com scrypt, token assinado com HMAC-SHA256, limite de tentativas de login e cabeçalhos de segurança com CSP.
- **Banco:** PostgreSQL (Supabase). Uma restrição `EXCLUDE` (gist) impede reservas sobrepostas do mesmo lumi; um índice único parcial impede dois desafios no mesmo horário e dois encontros abertos do mesmo jogador; `pg_advisory_xact_lock` serializa as reservas para respeitar a capacidade sob concorrência; `FOR UPDATE` protege a energia e os encontros.
- **PokeAPI:** lista de espécies em cache por 7 dias e detalhe por 30 dias, com uso do cache antigo se a API falhar.
- **Front-end:** React 18, react-router e Vite. Fontes locais (Fraunces, Instrument Sans, IBM Plex Mono), céu em canvas, animações de entrada e respeito a `prefers-reduced-motion`.
- **Testes:** `node --test` com PostgreSQL real e uma PokeAPI falsa (33 testes: regras puras e integração, incluindo concorrência).

## Regras da creche e dos desafios

- Diária de 40 luas. Insígnia Eclipse: -20%. Estadia de 7+ noites: -10%. Teto: 30%. Máximo de 30 noites. 5 vagas por dia.
- Estados da reserva: pendente, aprovada, em estadia, finalizada (ou recusada/cancelada). Check-in só a partir da data de entrada.
- Cada noite cumprida dá 1 nível (máximo de 10 por estadia).
- Lumi hospedado não luta; lumi com desafio marcado não pode ser reservado.
- A Líder atende de terça a sábado, das 14h às 17h (UTC-3). Só ela registra o resultado, e vencer concede a Insígnia uma única vez.

## Quem pode fazer o quê

- **Cadastro público** cria sempre um **treinador**. Não há como escolher outro papel, nem pelo cadastro nem pelo perfil.
- **Líder:** uma única conta, criada pelo servidor na primeira inicialização a partir de `LIDER_EMAIL` e `LIDER_SENHA` (senha com 12+ caracteres). Só ela concede lumis especiais, gera horários, registra resultados de desafios e promove alguém à equipe. O e-mail da Líder é reservado: ninguém consegue cadastrá-lo antes. A senha pode ser trocada no Perfil.
- **Equipe:** aprova e recusa reservas e faz check-in/out. Não concede lumis e não promove ninguém.
- As credenciais da Líder **nunca vão para o repositório**: ficam nas variáveis de ambiente do Render.

## Como rodar

Requisitos: Node 22+ e PostgreSQL 14+ (com a extensão `btree_gist`, disponível no Supabase).

```bash
cp .env.example .env     # preencha DATABASE_URL e SESSION_SECRET
npm install
npm run migrate          # cria as tabelas (idempotente)
npm run build            # gera o front-end em dist/
npm start                # http://localhost:3000
```

Desenvolvimento: `npm run dev:server` e, em outro terminal, `npm run dev:web`.

Testes: `TEST_DATABASE_URL=postgresql://... npm test`

## Deploy (Supabase + Render)

1. Supabase: crie o projeto e copie a *connection string* (Project Settings > Database).
2. Render: *New > Blueprint* apontando para este repositório (`render.yaml`).
3. Defina `DATABASE_URL`, `LIDER_EMAIL` e `LIDER_SENHA`. `SESSION_SECRET` é gerado sozinho.
4. O servidor aplica o esquema ao iniciar e cria a conta da Líder. Health check: `/saude`.

O deploy real ainda não foi executado.

## Limitações conhecidas

- **A precisão do minigame é informada pelo navegador.** Um jogador mal-intencionado pode sempre enviar precisão máxima. O estrago é limitado: a chance continua presa à base da raridade, a energia é cobrada no servidor e míticos, lendários e divinos têm chance zero.
- O limitador de tentativas de login fica na memória (zera ao reiniciar e não vale entre várias instâncias).
- O token fica no `localStorage` (simples, porém exposto a XSS; a CSP reduz o risco).
- O equilíbrio dos tipos e das taxas de captura não foi testado com jogadores.
- As ilustrações são geradas por código. Ficam bem melhores que formas simples, mas não substituem um ilustrador profissional.
- O vídeo `video-ideia-projeto.mp4` mostra a primeira versão do projeto, antes da captura, do Lumidex e do novo visual.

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

### Fase 5: Captura, Lumidex e raridades
- [x] Minigame de captura com energia lunar e três orbes por encontro
- [x] Lumidex com silhuetas (nunca visto), cinza (visto) e cor (capturado)
- [x] Raridades: comum, raro, mítico, lendário e divino
- [x] Time e reservas só com lumis capturados (uma cópia por captura)
- [x] Concessão de míticos, lendários e divinos exclusivamente pela Líder, com registro do motivo

### Fase 6: Lendas e mistérios
- [x] 15 capítulos que se abrem conforme o progresso (capturas, tipos, estadias, Insígnia, concessões)
- [x] Texto dos capítulos trancados nunca sai do servidor

### Fase 7: Redesenho visual
- [x] Sistema visual próprio ("Observatório"), tipografia editorial, céu animado, animações de entrada
- [x] Criaturas originais geradas por semente e nomes originais

---

Projeto de fã, sem fins comerciais, criado para estudo. Pokémon e todos os nomes relacionados são marcas de seus respectivos donos. Unofficial fan project for study purposes, not affiliated with, sponsored or endorsed by The Pokémon Company, Nintendo, Game Freak or Creatures. All illustrations are original. A licença MIT vale apenas para o código e o conteúdo criados por mim.
