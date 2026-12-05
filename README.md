# Ginásio & Creche Eclipse

Sistema web de um ginásio Pokémon dos tipos Psíquico e Fantasma, na fictícia Vila Lunária, que também tem uma creche para os Pokémon dos treinadores.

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

## Lista de tarefas

### Fase 0: Base (reaproveitando o projeto Pandora)
- [ ] Criar o repositório com o servidor, a autenticação e o esqueleto React
- [ ] Criar o banco no Supabase
- [ ] Cadastro, login, perfil e tema novo
- [ ] Primeiro deploy no Render

### Fase 1: Meu Time e PokeAPI
- [ ] Busca de espécies com cache
- [ ] Página "Meu Time" com cartões
- [ ] Autocomplete e selos de tipo traduzidos

### Fase 2: Creche
- [ ] Regras de valor e de status, com testes
- [ ] Reservas com verificação de datas e vagas
- [ ] Painel para aprovar, recusar, check-in e check-out
- [ ] Diário e página da estadia
- [ ] Calendário de ocupação

### Fase 3: Desafios
- [ ] Horários disponíveis da Líder
- [ ] Agendamento com validações (Pokémon na creche não luta)
- [ ] Resultado, insígnia e desconto na creche

### Fase 4: Ranking e acabamento
- [ ] Ranking público
- [ ] Resumo de números no painel
- [ ] Efeitos visuais, modo escuro e responsividade
- [ ] README completo com prints

---

Projeto de fã, sem fins comerciais, criado para estudo. Pokémon e todos os nomes relacionados são marcas de seus respectivos donos. A licença MIT vale apenas para o código e o conteúdo criados por mim.
