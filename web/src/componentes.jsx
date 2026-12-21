import { TIPOS, RARIDADES, STATUS_RESERVA, STATUS_DESAFIO } from './util.js';

/* ---------- Criaturas ORIGINAIS ----------
   Geradas por semente (número da espécie): corpo, orelhas, cauda, olhos, boca e marcas variam;
   o tipo define a cor e um detalhe próprio. Nada aqui copia arte oficial. */
function prng(seed) { let s = (seed * 2654435761 + 12345) >>> 0; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const mistura = (a, b, t) => { const x = hex(a), y = hex(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
const CORPOS = [
  { d: 'M100 56 C150 50 160 100 156 130 C152 160 130 172 100 172 C70 172 48 160 44 130 C40 100 50 50 100 56z', olho: 100, orelha: [40, 66], braco: 130 },
  { d: 'M100 38 C138 38 150 78 148 112 C146 152 128 172 100 172 C72 172 54 152 52 112 C50 78 62 38 100 38z', olho: 90, orelha: [32, 52], braco: 122 },
  { d: 'M100 40 C128 40 142 62 142 86 C170 110 162 168 100 172 C38 168 30 110 58 86 C58 62 72 40 100 40z', olho: 88, orelha: [30, 52], braco: 128 },
  { d: 'M100 78 C160 74 170 120 160 148 C150 172 120 174 100 174 C80 174 50 172 40 148 C30 120 40 74 100 78z', olho: 112, orelha: [48, 86], braco: 138 },
  { d: 'M100 30 C124 68 158 94 156 130 C154 162 130 174 100 174 C70 174 46 162 44 130 C42 94 76 68 100 30z', olho: 116, orelha: [26, 78], braco: 140 },
  { d: 'M100 38 C140 38 154 70 150 100 C148 126 130 134 120 138 C140 142 146 160 134 170 L66 170 C54 160 60 142 80 138 C70 134 52 126 50 100 C46 70 60 38 100 38z', olho: 88, orelha: [38, 52], braco: 150 },
];

export function Avatar({ especieId = 0, tipo = 'lunar', tamanho = 120, flutuar = true, modo = 'cor' }) {
  const cor = (TIPOS[tipo] ?? TIPOS.lunar).cor;
  const r = prng(especieId + 7);
  const esc = (n) => Math.floor(r() * n);
  const corpo = CORPOS[esc(6)], orelhas = esc(6), cauda = esc(5), olhos = esc(4), boca = esc(3), marca = esc(4);
  const clara = mistura(cor, '#ffffff', .45), escura = mistura(cor, '#1b0c3a', .55), borda = mistura(cor, '#1b0c3a', .7), barriga = mistura(cor, '#ffffff', .72);
  const id = `c${especieId}-${tipo}`;
  const ey = corpo.olho, [ox, oy] = corpo.orelha;
  const iris = tipo === 'penumbra' ? '#ffe27a' : '#2a1450';
  const lado = (f) => [f(-1), f(1)];

  const orelhasSvg = [
    null,
    lado((k) => <path key={k} d={`M${100 + k * ox} ${oy + 22} L${100 + k * (ox + 8)} ${oy - 22} L${100 + k * (ox - 22)} ${oy + 6}z`} fill={`url(#${id})`} stroke={borda} strokeWidth="3" strokeLinejoin="round" />),
    lado((k) => <circle key={k} cx={100 + k * ox} cy={oy} r="17" fill={`url(#${id})`} stroke={borda} strokeWidth="3" />),
    lado((k) => <ellipse key={k} cx={100 + k * (ox - 6)} cy={oy - 22} rx="12" ry="32" transform={`rotate(${k * 14} ${100 + k * (ox - 6)} ${oy - 22})`} fill={`url(#${id})`} stroke={borda} strokeWidth="3" />),
    lado((k) => <path key={k} d={`M${100 + k * (ox - 10)} ${oy + 12} Q${100 + k * (ox + 16)} ${oy - 6} ${100 + k * (ox + 4)} ${oy - 34}`} fill="none" stroke={clara} strokeWidth="9" strokeLinecap="round" />),
    lado((k) => <g key={k}><path d={`M${100 + k * 14} ${oy + 10} Q${100 + k * (ox - 4)} ${oy - 30} ${100 + k * ox} ${oy - 36}`} fill="none" stroke={borda} strokeWidth="3" /><circle cx={100 + k * ox} cy={oy - 38} r="7" fill={clara} stroke={borda} strokeWidth="2.5" /></g>),
  ][orelhas];

  const caudaSvg = [
    null,
    <path d="M148 150 C184 150 188 112 168 104" fill="none" stroke={`url(#${id})`} strokeWidth="14" strokeLinecap="round" />,
    <circle cx="160" cy="146" r="17" fill={clara} stroke={borda} strokeWidth="3" />,
    <path d="M148 150 C172 130 184 138 190 112 C168 116 156 124 148 150z" fill={clara} stroke={borda} strokeWidth="3" strokeLinejoin="round" />,
    <path d="M146 158 L186 164 L152 136z" fill={escura} stroke={borda} strokeWidth="3" strokeLinejoin="round" />,
  ][cauda];

  const olhosSvg = [
    lado((k) => <g key={k}><circle cx={100 + k * 22} cy={ey} r="8.5" fill={iris} /><circle cx={100 + k * 22 + 2.5} cy={ey - 3} r="3" fill="#fff" /></g>),
    lado((k) => <path key={k} d={`M${100 + k * 22 - 9} ${ey} Q${100 + k * 22} ${ey + 9} ${100 + k * 22 + 9} ${ey}`} fill="none" stroke={iris} strokeWidth="4.5" strokeLinecap="round" />),
    lado((k) => <g key={k}><ellipse cx={100 + k * 22} cy={ey} rx="11" ry="13" fill="#fff" stroke={borda} strokeWidth="2" /><circle cx={100 + k * 22} cy={ey + 1} r="7.5" fill={tipo === 'penumbra' ? '#ffe27a' : '#2a6cff'} /><circle cx={100 + k * 22} cy={ey + 1} r="3.6" fill="#10062a" /><circle cx={100 + k * 22 + 3} cy={ey - 3} r="2.4" fill="#fff" /></g>),
    <g><ellipse cx="100" cy={ey} rx="22" ry="15" fill="#fff" stroke={borda} strokeWidth="2" /><circle cx="100" cy={ey} r="10" fill={tipo === 'penumbra' ? '#ffe27a' : '#2a6cff'} /><circle cx="100" cy={ey} r="4.6" fill="#10062a" /><circle cx="104" cy={ey - 4} r="3" fill="#fff" /></g>,
  ][olhos];

  const bocaSvg = [
    <path d={`M92 ${ey + 18} Q100 ${ey + 26} 108 ${ey + 18}`} fill="none" stroke={borda} strokeWidth="3.4" strokeLinecap="round" />,
    <path d={`M88 ${ey + 18} Q94 ${ey + 25} 100 ${ey + 18} Q106 ${ey + 25} 112 ${ey + 18}`} fill="none" stroke={borda} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />,
    <g><ellipse cx="100" cy={ey + 21} rx="6" ry="5.5" fill={borda} /><ellipse cx="100" cy={ey + 23} rx="3.4" ry="2.4" fill="#ff8da1" /></g>,
  ][boca];

  const marcasSvg = [
    null,
    <ellipse cx="100" cy={ey + 38} rx="26" ry="22" fill={barriga} opacity=".75" />,
    <g fill={escura} opacity=".38"><circle cx="70" cy={ey + 30} r="7" /><circle cx="132" cy={ey + 38} r="9" /><circle cx="86" cy={ey + 54} r="5" /></g>,
    <g fill="none" stroke={escura} strokeWidth="5" strokeLinecap="round" opacity=".4"><path d={`M${100 - 40} ${ey + 26} Q100 ${ey + 8} ${100 + 40} ${ey + 26}`} /><path d={`M${100 - 46} ${ey + 42} Q100 ${ey + 24} ${100 + 46} ${ey + 42}`} /></g>,
  ][marca];

  const topo = ey - 52; // posição aproximada do alto da cabeça
  const extra = {
    lunar: <g transform={`translate(100 ${ey - 34})`}><path d="M5 -9 a10 10 0 1 0 5 15 a8 8 0 0 1 -5 -15z" fill="#fff6c8" stroke={borda} strokeWidth="1.8" /></g>,
    penumbra: <g fill="#ffe27a" opacity=".9"><path d="M40 50 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z" /><circle cx="162" cy="62" r="2.6" /></g>,
    nevoa: <g fill="#fff" opacity=".55"><circle cx="58" cy="164" r="13" /><circle cx="80" cy="172" r="12" /><circle cx="122" cy="172" r="13" /><circle cx="146" cy="164" r="12" /></g>,
    cristal: <g stroke={borda} strokeWidth="2" strokeLinejoin="round"><path d={`M92 ${ey - 40} l8 -26 8 26z`} fill="#fff" opacity=".9" /><path d={`M110 ${ey - 38} l8 -16 6 18z`} fill={clara} /><path d={`M80 ${ey - 38} l-6 -14 -6 18z`} fill={clara} /></g>,
    raiz: <g stroke={borda} strokeWidth="2.4" strokeLinejoin="round"><path d={`M100 ${ey - 42} q0 -14 4 -20`} fill="none" strokeLinecap="round" /><path d={`M104 ${ey - 62} q16 -10 24 4 q-16 8 -24 -4z`} fill="#8fe39a" /><path d={`M102 ${ey - 56} q-14 -10 -22 2 q14 8 22 -2z`} fill="#6cc87a" /></g>,
    mare: <g fill="none" stroke="#bfe0ff" strokeWidth="2.4" strokeLinecap="round" opacity=".85"><path d="M44 148 q8 -8 16 0 t16 0" /><path d="M126 160 q8 -8 16 0 t16 0" /><circle cx="150" cy="70" r="5" /><circle cx="160" cy="54" r="3" /></g>,
    engrenagem: <g transform="translate(142 78)" fill={clara} stroke={borda} strokeWidth="2"><circle r="11" />{[0, 45, 90, 135].map((a) => <rect key={a} x="-3.5" y="-16" width="7" height="32" rx="2" transform={`rotate(${a})`} />)}<circle r="11" /><circle r="4.4" fill={borda} /></g>,
  }[tipo];

  return (
    <svg className={`avatar ${flutuar && modo === 'cor' ? 'flutua' : ''} ${modo !== 'cor' ? modo : ''}`} width={tamanho} height={tamanho} viewBox="0 0 200 200" role="img" aria-label="Lumi">
      <defs>
        <radialGradient id={id} cx="38%" cy="28%" r="85%"><stop offset="0" stopColor={clara} /><stop offset=".5" stopColor={cor} /><stop offset="1" stopColor={escura} /></radialGradient>
      </defs>
      <ellipse cx="100" cy="178" rx="56" ry="7" fill="#000" opacity=".28" />
      {caudaSvg}
      {orelhasSvg}
      <ellipse cx="72" cy="174" rx="17" ry="8" fill={escura} stroke={borda} strokeWidth="2.5" /><ellipse cx="128" cy="174" rx="17" ry="8" fill={escura} stroke={borda} strokeWidth="2.5" />
      <path d={corpo.d} fill={`url(#${id})`} stroke={borda} strokeWidth="3.4" strokeLinejoin="round" />
      <ellipse cx="62" cy={corpo.braco} rx="9" ry="13" fill={cor} stroke={borda} strokeWidth="2.6" transform={`rotate(18 62 ${corpo.braco})`} /><ellipse cx="138" cy={corpo.braco} rx="9" ry="13" fill={cor} stroke={borda} strokeWidth="2.6" transform={`rotate(-18 138 ${corpo.braco})`} />
      {marcasSvg}
      <ellipse cx="78" cy={ey - 16} rx="22" ry="10" fill="#fff" opacity=".22" transform={`rotate(-20 78 ${ey - 16})`} />
      {extra}
      <ellipse cx="68" cy={ey + 12} rx="8" ry="5" fill="#ff7a9c" opacity=".5" /><ellipse cx="132" cy={ey + 12} rx="8" ry="5" fill="#ff7a9c" opacity=".5" />
      {olhosSvg}{bocaSvg}
    </svg>
  );
}

export function TipoBadge({ tipo }) {
  const t = TIPOS[tipo];
  if (!t) return null;
  return <span className="badge"><i style={{ background: t.cor }} />{t.nome}</span>;
}

/** Moldura de "espécime" estilo catálogo de observatório. */
export function Placa({ especieId, tipo, tamanho = 120, legenda, modo = 'cor' }) {
  const cor = (TIPOS[tipo] ?? TIPOS.lunar).cor;
  return (
    <figure className="placa" style={{ '--tipo': cor }}>
      <div className="placa-arte">
        <span className="placa-anel" aria-hidden="true" />
        <Avatar especieId={especieId} tipo={tipo} tamanho={tamanho} modo={modo} />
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

export function RaridadeBadge({ raridade }) {
  const r = RARIDADES[raridade];
  if (!r) return null;
  return <span className={`raridade r-${raridade}`}>{r.nome}</span>;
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
