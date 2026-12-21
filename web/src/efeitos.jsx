import { useEffect, useRef, useState } from 'react';

/** Revela o conteúdo quando ele entra na tela (respeita prefers-reduced-motion via CSS). */
export function Revelar({ children, atraso = 0, como: Tag = 'div', className = '', ...resto }) {
  const ref = useRef(null);
  const [visto, setVisto] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === 'undefined') { setVisto(true); return; }
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setVisto(true); io.disconnect(); } }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return <Tag ref={ref} className={`revelar ${visto ? 'visto' : ''} ${className}`} style={{ '--atraso': `${atraso}ms` }} {...resto}>{children}</Tag>;
}

/** Número que sobe até o valor final ao aparecer. */
export function Contador({ valor, sufixo = '', duracao = 1400 }) {
  const ref = useRef(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!el || reduzido || typeof IntersectionObserver === 'undefined') { setN(valor); return; }
    let raf;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const passo = (t) => { const k = Math.min(1, (t - t0) / duracao); setN(Math.round(valor * (1 - Math.pow(1 - k, 3)))); if (k < 1) raf = requestAnimationFrame(passo); };
      raf = requestAnimationFrame(passo);
    }, { threshold: 0.4 });
    io.observe(el);
    return () => { io.disconnect(); cancelAnimationFrame(raf); };
  }, [valor, duracao]);
  return <span ref={ref}>{n}{sufixo}</span>;
}

/** Céu de fundo: estrelas que cintilam e se movem de leve com o scroll. */
export function Ceu() {
  const ref = useRef(null);
  useEffect(() => {
    const cv = ref.current; const ctx = cv.getContext('2d');
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let w, h, estrelas, raf, y = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const iniciar = () => {
      w = cv.clientWidth; h = cv.clientHeight; cv.width = w * dpr; cv.height = h * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const qtd = Math.round((w * h) / 9000);
      estrelas = Array.from({ length: qtd }, () => ({ x: Math.random() * w, y: Math.random() * h, r: Math.random() * 1.1 + .25, p: Math.random() * 6.28, v: .4 + Math.random() * 1.2, z: .2 + Math.random() * .8 }));
    };
    const cor = () => getComputedStyle(document.documentElement).getPropertyValue('--estrela').trim() || '#fff';
    const desenhar = (t) => {
      ctx.clearRect(0, 0, w, h); ctx.fillStyle = cor();
      for (const e of estrelas) {
        const a = reduzido ? .5 : .25 + .55 * (.5 + .5 * Math.sin(e.p + t / 1000 * e.v));
        ctx.globalAlpha = a;
        const py = (((e.y - y * e.z * .15) % h) + h) % h;
        ctx.beginPath(); ctx.arc(e.x, py, e.r, 0, 6.283); ctx.fill();
      }
      if (!reduzido) raf = requestAnimationFrame(desenhar);
    };
    const rolar = () => { y = window.scrollY; if (reduzido) desenhar(0); };
    iniciar(); desenhar(0);
    window.addEventListener('resize', iniciar); window.addEventListener('scroll', rolar, { passive: true });
    return () => { cancelAnimationFrame(raf); window.removeEventListener('resize', iniciar); window.removeEventListener('scroll', rolar); };
  }, []);
  return <canvas ref={ref} className="ceu" aria-hidden="true" />;
}

/** Lua grande com as fases animadas (terminador em movimento) e anéis orbitais. */
export function LuaFases() {
  return (
    <svg className="lua-fases" viewBox="0 0 400 400" role="img" aria-label="Lua que muda de fase lentamente">
      <defs>
        <radialGradient id="lf-corpo" cx="38%" cy="34%" r="75%">
          <stop offset="0" stopColor="#fbf0cf" /><stop offset=".55" stopColor="#d8b45e" /><stop offset="1" stopColor="#7a5c1c" />
        </radialGradient>
        <radialGradient id="lf-halo" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="#d8b45e" stopOpacity=".28" /><stop offset="1" stopColor="#d8b45e" stopOpacity="0" />
        </radialGradient>
        <clipPath id="lf-disco"><circle cx="200" cy="200" r="104" /></clipPath>
        <mask id="lf-fase">
          <rect width="400" height="400" fill="#000" />
          <circle cx="200" cy="200" r="104" fill="#fff" />
          <circle cx="200" cy="200" r="104" fill="#000">
            <animate attributeName="cx" values="200;300;200;100;200" keyTimes="0;.25;.5;.75;1" dur="24s" repeatCount="indefinite" />
          </circle>
        </mask>
      </defs>
      <circle cx="200" cy="200" r="190" fill="url(#lf-halo)" />
      <g className="orbita o1"><circle cx="200" cy="200" r="150" fill="none" stroke="currentColor" strokeWidth=".8" strokeDasharray="2 7" /><circle cx="350" cy="200" r="4" fill="#d8b45e" /></g>
      <g className="orbita o2"><circle cx="200" cy="200" r="176" fill="none" stroke="currentColor" strokeWidth=".6" /><circle cx="200" cy="24" r="2.6" fill="currentColor" /></g>
      <circle cx="200" cy="200" r="104" fill="currentColor" opacity=".08" />
      <g mask="url(#lf-fase)"><circle cx="200" cy="200" r="104" fill="url(#lf-corpo)" />
        <g clipPath="url(#lf-disco)" fill="#7a5c1c" opacity=".35"><circle cx="170" cy="170" r="14" /><circle cx="232" cy="224" r="20" /><circle cx="214" cy="150" r="8" /><circle cx="160" cy="236" r="9" /></g>
      </g>
    </svg>
  );
}
