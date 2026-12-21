import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../api.js';
import { Avatar, TipoBadge, RaridadeBadge, Carregando, Aviso, Cabeca } from '../componentes.jsx';

const RAIO_ALVO = 64;

/** Anel de captura: um anel pulsa em volta do lumi; acerte o lançamento quando ele coincidir com o anel-alvo. */
function Anel({ ativo, onLancar, rodada, children }) {
  const [raio, setRaio] = useState(110);
  const [marca, setMarca] = useState(null);
  const raioRef = useRef(110);
  const inicio = useRef(performance.now());

  useEffect(() => {
    setMarca(null);
    if (!ativo) return undefined;
    inicio.current = performance.now();
    const reduzido = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    let raf;
    const passo = (t) => {
      const fase = ((t - inicio.current) / (reduzido ? 3200 : 1500)) % 1;
      const r = RAIO_ALVO + (122 - RAIO_ALVO) * (0.5 + 0.5 * Math.cos(fase * 2 * Math.PI));
      raioRef.current = r; setRaio(r);
      raf = requestAnimationFrame(passo);
    };
    raf = requestAnimationFrame(passo);
    return () => cancelAnimationFrame(raf);
  }, [ativo, rodada]);

  const lancar = useCallback(() => {
    if (!ativo) return;
    const precisao = Math.max(0, 1 - Math.abs(raioRef.current - RAIO_ALVO) / 58);
    setMarca(precisao);
    onLancar(precisao);
  }, [ativo, onLancar]);

  useEffect(() => {
    const tecla = (e) => { if (e.code === 'Space' && ativo) { e.preventDefault(); lancar(); } };
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [ativo, lancar]);

  const perto = Math.abs(raio - RAIO_ALVO) < 9;
  return (
    <>
      <div className="palco">
        <svg className="anel" viewBox="-130 -130 260 260" aria-hidden="true">
          <circle r={RAIO_ALVO} className="anel-alvo" />
          <circle r={raio} className={`anel-vivo ${perto ? 'perto' : ''}`} />
        </svg>
        {children}
      </div>
      <button className="botao grande lancar" disabled={!ativo} onClick={lancar}>Lançar orbe <span aria-hidden="true">●</span></button>
      <p className="mono mudo dica-anel" aria-live="polite">{marca === null ? 'Solte quando o anel encaixar · espaço' : marca > 0.8 ? 'Perfeito!' : marca > 0.5 ? 'Bom lançamento' : 'Fraco…'}</p>
    </>
  );
}

function Energia({ info }) {
  const [agora, setAgora] = useState(Date.now());
  useEffect(() => { const h = setInterval(() => setAgora(Date.now()), 1000); return () => clearInterval(h); }, []);
  const falta = info.proxima_em ? Math.max(0, Math.ceil((new Date(info.proxima_em).getTime() - agora) / 1000)) : 0;
  const mm = String(Math.floor(falta / 60)).padStart(2, '0'), ss = String(falta % 60).padStart(2, '0');
  return (
    <div className="energia" role="status" aria-label={`Energia lunar ${info.energia} de ${info.max}`}>
      <div className="pips">{Array.from({ length: info.max }, (_, i) => <i key={i} className={i < info.energia ? 'cheio' : ''} />)}</div>
      <span className="mono">Energia lunar {info.energia}/{info.max}{info.proxima_em && info.energia < info.max ? ` · +1 em ${mm}:${ss}` : ''}</span>
    </div>
  );
}

export default function Capturar() {
  const [info, setInfo] = useState(null);
  const [enc, setEnc] = useState(null);
  const [revelado, setRevelado] = useState(false);
  const [fim, setFim] = useState(null); // { tipo: 'capturado' | 'fugiu', especie }
  const [msg, setMsg] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [rodada, setRodada] = useState(0);

  const carregar = async () => {
    try { const i = await get('/captura'); setInfo(i); setEnc(i.encontro); } catch (e) { setErro(e.message); }
  };
  useEffect(() => { carregar(); }, []);
  useEffect(() => { setRevelado(false); if (enc) { const h = setTimeout(() => setRevelado(true), 1100); return () => clearTimeout(h); } return undefined; }, [enc?.id]);

  const procurar = async () => {
    setErro(''); setMsg(''); setFim(null); setOcupado(true);
    try { const r = await post('/captura/encontro'); setEnc(r.encontro); await carregar(); } catch (e) { setErro(e.message); } finally { setOcupado(false); }
  };
  const lancar = async (precisao) => {
    if (ocupado) return;
    setOcupado(true); setErro('');
    try {
      const r = await post(`/captura/encontro/${enc.id}/orbe`, { precisao });
      if (r.resultado === 'capturado') { setFim({ tipo: 'capturado', especie: r.especie }); setEnc(null); }
      else if (r.resultado === 'fugiu') { setFim({ tipo: 'fugiu', especie: r.especie }); setEnc(null); }
      else { setEnc((e) => ({ ...e, tentativas: r.tentativas })); setMsg(r.quase ? 'Quase! Ele balançou a orbe e escapou.' : 'A orbe se abriu. O lumi escapou dela.'); setRodada((n) => n + 1); }
      await carregar();
    } catch (e) { setErro(e.message); } finally { setOcupado(false); }
  };
  const fugir = async () => { try { await post(`/captura/encontro/${enc.id}/fugir`); setEnc(null); setMsg('Você se afastou em silêncio.'); await carregar(); } catch (e) { setErro(e.message); } };

  if (!info) return erro ? <Aviso erro={erro} /> : <Carregando />;
  const semEnergia = info.energia < 1;
  const e = enc?.especie;

  return (
    <>
      <Cabeca n="02" rotulo="Campo" titulo={<>Capture um <em>lumi</em></>}>Explore a colina, encontre lumis selvagens e lance orbes lunares. Só quem você captura pode entrar no seu time.</Cabeca>
      <Energia info={info} />
      <Aviso erro={erro} />
      {msg && <p className="aviso" role="status">{msg}</p>}

      {!enc && !fim && (
        <section className="cartao campo vazio-campo">
          <div className="campo-fundo" aria-hidden="true" />
          <p className="mono eyebrow"><span>Colina da Vila</span></p>
          <h2>{semEnergia ? 'Sua energia lunar acabou.' : 'Tudo parece quieto…'}</h2>
          <p className="mudo">{semEnergia ? 'Ela volta aos poucos: 1 ponto a cada 5 minutos.' : 'Algo se mexe na névoa. Cada busca gasta 1 de energia.'}</p>
          <button className="botao grande" disabled={semEnergia || ocupado} onClick={procurar}>Procurar lumi <span aria-hidden="true">→</span></button>
          <p className="mono mudo pequeno">Míticos, lendários e divinos não aparecem no mato. Só a Líder os concede.</p>
        </section>
      )}

      {enc && e && (
        <section className="cartao campo cena">
          <div className="campo-fundo" aria-hidden="true" />
          <p className="mono eyebrow"><span>Encontro</span> Um lumi selvagem apareceu</p>
          <div className="cena-grade">
            <div className="cena-lumi">
              <Anel ativo={revelado && !ocupado} onLancar={lancar} rodada={rodada}>
                <div className={`cena-criatura ${revelado ? 'revelado' : ''}`}><Avatar especieId={e.id} tipo={e.tipo} tamanho={132} modo={revelado ? 'cor' : 'silhueta'} flutuar /></div>
              </Anel>
            </div>
            <div className="cena-info">
              <h2>{revelado ? e.nome : '???'}</h2>
              {revelado && <div className="linha"><TipoBadge tipo={e.tipo} /><RaridadeBadge raridade={e.raridade} /></div>}
              <p className="mono mudo">Orbes restantes</p>
              <div className="pips orbes">{Array.from({ length: info.tentativas }, (_, i) => <i key={i} className={i < enc.tentativas ? 'cheio' : ''} />)}</div>
              <p className="mudo pequeno">{e.raridade === 'raro' ? 'Raro: mais difícil de prender, então a precisão importa.' : 'Quanto mais certeiro o lançamento, maior a chance.'}</p>
              <button className="botao-sec" onClick={fugir}>Afastar-se</button>
            </div>
          </div>
        </section>
      )}

      {fim && (
        <section className={`cartao campo resultado ${fim.tipo}`}>
          <div className="campo-fundo" aria-hidden="true" />
          <Avatar especieId={fim.especie.id} tipo={fim.especie.tipo} tamanho={150} modo={fim.tipo === 'capturado' ? 'cor' : 'visto'} />
          <h2>{fim.tipo === 'capturado' ? `${fim.especie.nome} foi capturado!` : `${fim.especie.nome} fugiu…`}</h2>
          <div className="linha"><TipoBadge tipo={fim.especie.tipo} /><RaridadeBadge raridade={fim.especie.raridade} /></div>
          <p className="mudo">{fim.tipo === 'capturado' ? 'Registrado no Lumidex. Agora você pode escalá-lo no seu time.' : 'Ficou registrado no Lumidex como visto. Procure outro encontro para tentar de novo.'}</p>
          <div className="botoes">
            <button className="botao" disabled={semEnergia} onClick={procurar}>Procurar outro</button>
            {fim.tipo === 'capturado' && <Link className="botao-sec" to="/time">Ir ao meu time</Link>}
            <Link className="botao-sec" to="/lumidex">Ver Lumidex</Link>
          </div>
        </section>
      )}
    </>
  );
}
