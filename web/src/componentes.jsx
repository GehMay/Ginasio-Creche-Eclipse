import { TIPOS, STATUS_RESERVA, STATUS_DESAFIO } from './util.js';

/** Criaturas ORIGINAIS em SVG (desenhadas para este projeto). A forma depende do número da espécie; a cor, do tipo. */
export function Avatar({ especieId = 0, tipo = 'lunar', tamanho = 120, flutuar = true }) {
  const cor = (TIPOS[tipo] ?? TIPOS.lunar).cor;
  const escura = `color-mix(in srgb, ${cor} 45%, #1b0c3a)`;
  const id = `g${especieId}-${tipo}-${tamanho}`;
  const forma = especieId % 3;
  return (
    <svg className={flutuar ? 'avatar flutua' : 'avatar'} width={tamanho} height={tamanho} viewBox="0 0 200 200" role="img" aria-label="Criatura">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={cor} /><stop offset="1" stopColor={escura} />
        </linearGradient>
      </defs>
      {forma === 0 && (<g>
        <path d="M40 110C40 60 70 30 100 30s60 30 60 80v62l-15-14-15 14-15-14-15 14-15-14-15 14-15-14z" fill={`url(#${id})`} stroke={cor} strokeWidth="3" />
        <path d="M68 92q14 -14 28 0q-14 6 -28 0z" fill="#ffe27a" /><path d="M110 92q14 -14 28 0q-14 6 -28 0z" fill="#ffe27a" />
        <path d="M82 124q18 16 36 0" fill="none" stroke="#ffe27a" strokeWidth="5" strokeLinecap="round" />
      </g>)}
      {forma === 1 && (<g>
        <circle cx="100" cy="105" r="62" fill={`url(#${id})`} stroke={cor} strokeWidth="3" />
        <ellipse cx="100" cy="100" rx="34" ry="24" fill="#1b0c3a" /><circle cx="100" cy="100" r="15" fill="#6be3ff" /><circle cx="104" cy="96" r="5" fill="#fff" />
        <circle cx="34" cy="50" r="12" fill={cor} opacity=".85" /><circle cx="170" cy="62" r="9" fill={cor} opacity=".85" /><circle cx="160" cy="160" r="7" fill={cor} opacity=".7" />
      </g>)}
      {forma === 2 && (<g>
        <path d="M128 20a84 84 0 1 0 40 128A68 68 0 0 1 128 20z" fill={`url(#${id})`} stroke={cor} strokeWidth="3" />
        <circle cx="82" cy="104" r="9" fill="#1b0c3a" /><circle cx="85" cy="101" r="3" fill="#fff" />
        <path d="M62 134q22 14 44 -2" fill="none" stroke="#1b0c3a" strokeWidth="5" strokeLinecap="round" />
        <path d="M158 40l4 10 10 4-10 4-4 10-4-10-10-4 10-4z" fill="#fff" />
      </g>)}
    </svg>
  );
}

export function TipoBadge({ tipo }) {
  const t = TIPOS[tipo];
  if (!t) return null;
  return <span className="badge"><i style={{ background: t.cor }} />{t.nome}</span>;
}

/** Moldura de "espécime" estilo catálogo de observatório. */
export function Placa({ especieId, tipo, tamanho = 120, legenda }) {
  const cor = (TIPOS[tipo] ?? TIPOS.lunar).cor;
  return (
    <figure className="placa" style={{ '--tipo': cor }}>
      <div className="placa-arte">
        <span className="placa-anel" aria-hidden="true" />
        <Avatar especieId={especieId} tipo={tipo} tamanho={tamanho} />
      </div>
      <figcaption className="mono">{legenda ?? `Nº ${String(especieId).padStart(3, '0')}`}</figcaption>
    </figure>
  );
}

export function Cabeca({ n, rotulo, titulo, children }) {
  return (
    <header className="cabeca">
      <p className="mono eyebrow"><span>{n}</span> {rotulo}</p>
      <h1>{titulo}</h1>
      {children && <p className="cabeca-sub">{children}</p>}
    </header>
  );
}

export function StatusBadge({ status, tipo = 'reserva' }) {
  const m = (tipo === 'reserva' ? STATUS_RESERVA : STATUS_DESAFIO)[status];
  return <span className={`status ${m?.classe ?? ''}`}>{m?.nome ?? status}</span>;
}

export function Carregando({ texto = 'Carregando…' }) { return <p className="mudo carregando" role="status">{texto}</p>; }
export function Aviso({ erro }) { return erro ? <p className="aviso erro" role="alert">{erro}</p> : null; }
export function Vazio({ children }) { return <p className="vazio">{children}</p>; }
export function Insignia({ tamanho = 56 }) {
  return (
    <span className="insignia" style={{ width: tamanho, height: tamanho }} title="Insígnia Eclipse">
      <svg viewBox="0 0 100 100" width={tamanho * 0.6} height={tamanho * 0.6}><path d="M62 12a38 38 0 1 0 26 60A30 30 0 0 1 62 12z" fill="#2a1450" /></svg>
    </span>
  );
}
