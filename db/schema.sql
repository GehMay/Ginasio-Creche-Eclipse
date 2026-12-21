-- Esquema do Ginásio & Creche Eclipse (PostgreSQL 14+, compatível com Supabase).
-- Idempotente: pode ser executado várias vezes.
CREATE EXTENSION IF NOT EXISTS btree_gist;

CREATE TABLE IF NOT EXISTS usuarios (
  id          SERIAL PRIMARY KEY,
  nome        TEXT NOT NULL CHECK (length(trim(nome)) BETWEEN 2 AND 60),
  email       TEXT NOT NULL,
  senha_hash  TEXT NOT NULL,
  papel       TEXT NOT NULL DEFAULT 'treinador' CHECK (papel IN ('treinador','equipe','lider')),
  tema        TEXT NOT NULL DEFAULT 'escuro' CHECK (tema IN ('escuro','claro')),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS usuarios_email_uq ON usuarios (lower(email));

-- Lista de nomes das espécies (para o autocomplete) e detalhes já consultados na PokeAPI.
CREATE TABLE IF NOT EXISTS catalogo_especies (
  id            INTEGER PRIMARY KEY,
  nome          TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS catalogo_nome_idx ON catalogo_especies (lower(nome) text_pattern_ops);

CREATE TABLE IF NOT EXISTS especies_cache (
  id            INTEGER PRIMARY KEY,
  nome          TEXT NOT NULL,
  habitat       TEXT,
  cor           TEXT NOT NULL,
  tipo          TEXT NOT NULL,
  atualizado_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS criaturas (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  especie_id  INTEGER NOT NULL REFERENCES especies_cache(id),
  apelido     TEXT CHECK (apelido IS NULL OR length(apelido) <= 30),
  nivel       INTEGER NOT NULL DEFAULT 1 CHECK (nivel BETWEEN 1 AND 100),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS criaturas_usuario_idx ON criaturas (usuario_id);

CREATE TABLE IF NOT EXISTS reservas (
  id              SERIAL PRIMARY KEY,
  usuario_id      INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criatura_id     INTEGER NOT NULL REFERENCES criaturas(id) ON DELETE CASCADE,
  entrada         DATE NOT NULL,
  saida           DATE NOT NULL,
  status          TEXT NOT NULL DEFAULT 'pendente'
                  CHECK (status IN ('pendente','aprovada','recusada','cancelada','em_estadia','finalizada')),
  valor_bruto     INTEGER NOT NULL CHECK (valor_bruto >= 0),
  desconto_pct    INTEGER NOT NULL DEFAULT 0 CHECK (desconto_pct BETWEEN 0 AND 100),
  valor_total     INTEGER NOT NULL CHECK (valor_total >= 0),
  niveis_ganhos   INTEGER NOT NULL DEFAULT 0,
  checkin_em      TIMESTAMPTZ,
  checkout_em     TIMESTAMPTZ,
  criado_em       TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK (saida > entrada),
  -- A mesma criatura não pode ter duas reservas ativas com datas sobrepostas.
  CONSTRAINT reservas_sem_sobreposicao EXCLUDE USING gist (
    criatura_id WITH =,
    daterange(entrada, saida, '[)') WITH &&
  ) WHERE (status IN ('pendente','aprovada','em_estadia'))
);
CREATE INDEX IF NOT EXISTS reservas_periodo_idx ON reservas USING gist (daterange(entrada, saida, '[)'));
CREATE INDEX IF NOT EXISTS reservas_usuario_idx ON reservas (usuario_id);

CREATE TABLE IF NOT EXISTS diario (
  id          SERIAL PRIMARY KEY,
  reserva_id  INTEGER NOT NULL REFERENCES reservas(id) ON DELETE CASCADE,
  autor_id    INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  texto       TEXT NOT NULL CHECK (length(trim(texto)) BETWEEN 1 AND 500),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS diario_reserva_idx ON diario (reserva_id, criado_em);

CREATE TABLE IF NOT EXISTS horarios_lider (
  id      SERIAL PRIMARY KEY,
  inicio  TIMESTAMPTZ NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS desafios (
  id            SERIAL PRIMARY KEY,
  usuario_id    INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  criatura_id   INTEGER NOT NULL REFERENCES criaturas(id) ON DELETE CASCADE,
  horario_id    INTEGER NOT NULL REFERENCES horarios_lider(id) ON DELETE CASCADE,
  status        TEXT NOT NULL DEFAULT 'agendado' CHECK (status IN ('agendado','vitoria','derrota','cancelado')),
  criado_em     TIMESTAMPTZ NOT NULL DEFAULT now(),
  resolvido_em  TIMESTAMPTZ
);
-- Um horário só pode ter um desafio ativo ou concluído; cancelar libera o horário.
CREATE UNIQUE INDEX IF NOT EXISTS desafios_horario_uq ON desafios (horario_id) WHERE status <> 'cancelado';
CREATE INDEX IF NOT EXISTS desafios_usuario_idx ON desafios (usuario_id);

CREATE TABLE IF NOT EXISTS insignias (
  id             SERIAL PRIMARY KEY,
  usuario_id     INTEGER NOT NULL UNIQUE REFERENCES usuarios(id) ON DELETE CASCADE,
  desafio_id     INTEGER REFERENCES desafios(id) ON DELETE SET NULL,
  conquistada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ===== Captura, Lumidex e Lendas =====
ALTER TABLE especies_cache ADD COLUMN IF NOT EXISTS raridade TEXT NOT NULL DEFAULT 'comum';
ALTER TABLE especies_cache ADD COLUMN IF NOT EXISTS taxa_captura INTEGER;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'especies_raridade_ck') THEN
    ALTER TABLE especies_cache ADD CONSTRAINT especies_raridade_ck CHECK (raridade IN ('comum','raro','mitico','lendario','divino'));
  END IF;
END $$;

-- Cada linha = uma espécie já VISTA pelo treinador; capturas > 0 = já CAPTURADA (e quantas cópias tem).
CREATE TABLE IF NOT EXISTS lumidex (
  usuario_id          INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  especie_id          INTEGER NOT NULL,
  visto_em            TIMESTAMPTZ NOT NULL DEFAULT now(),
  capturas            INTEGER NOT NULL DEFAULT 0 CHECK (capturas >= 0),
  primeira_captura_em TIMESTAMPTZ,
  origem              TEXT NOT NULL DEFAULT 'selvagem' CHECK (origem IN ('selvagem','concessao','legado')),
  PRIMARY KEY (usuario_id, especie_id)
);

CREATE TABLE IF NOT EXISTS captura_jogador (
  usuario_id    INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  energia       INTEGER NOT NULL CHECK (energia >= 0),
  atualizada_em TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS encontros (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  especie_id  INTEGER NOT NULL,
  tentativas  INTEGER NOT NULL DEFAULT 3 CHECK (tentativas >= 0),
  status      TEXT NOT NULL DEFAULT 'aberto' CHECK (status IN ('aberto','capturado','fugiu')),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS encontros_um_aberto_uq ON encontros (usuario_id) WHERE status = 'aberto';

-- Registro das concessões feitas pela Líder (míticos, lendários e divinos).
CREATE TABLE IF NOT EXISTS concessoes (
  id          SERIAL PRIMARY KEY,
  usuario_id  INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  especie_id  INTEGER NOT NULL,
  lider_id    INTEGER REFERENCES usuarios(id) ON DELETE SET NULL,
  motivo      TEXT NOT NULL CHECK (length(trim(motivo)) BETWEEN 3 AND 200),
  criado_em   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Quem já tinha criaturas no time antes da captura existir mantém essas espécies como capturadas.
INSERT INTO lumidex (usuario_id, especie_id, capturas, primeira_captura_em, origem)
SELECT usuario_id, especie_id, count(*), now(), 'legado' FROM criaturas GROUP BY usuario_id, especie_id
ON CONFLICT (usuario_id, especie_id) DO NOTHING;
