import { useRef } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Placa, Insignia } from '../componentes.jsx';
import { LuaFases, Revelar, Contador } from '../efeitos.jsx';

const FASES = ['Nova', 'Crescente', 'Quarto crescente', 'Gibosa', 'Cheia', 'Minguante', 'Quarto minguante', 'Balsâmica'];

export default function Inicio() {
  const { usuario } = useAuth();
  const heroi = useRef(null);
  const mover = (e) => {
    const el = heroi.current; if (!el) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty('--mx', `${e.clientX - r.left}px`); el.style.setProperty('--my', `${e.clientY - r.top}px`);
  };
  return (
    <>
      <section className="heroi" ref={heroi} onPointerMove={mover}>
        <div className="heroi-texto">
          <p className="mono eyebrow entrada" style={{ '--d': '0ms' }}><span>Vila Lunária</span> Ginásio e creche de lumis</p>
          <h1 className="titulo-gigante">
            <span className="linha-t entrada" style={{ '--d': '80ms' }}>A lua decide</span>
            <span className="linha-t entrada" style={{ '--d': '200ms' }}>quem <em>descansa</em></span>
            <span className="linha-t entrada" style={{ '--d': '320ms' }}>e quem <em>luta</em>.</span>
          </h1>
          <p className="lead entrada" style={{ '--d': '480ms' }}>A Líder <strong>Selene</strong> cuida de um ginásio e de uma creche para os lumis dos treinadores. Capture, monte seu time, reserve uma estadia e desafie a Líder para conquistar a Insígnia Eclipse.</p>
          <div className="botoes entrada" style={{ '--d': '600ms' }}>
            {usuario ? <Link to="/time" className="botao grande">Ir para meu time <span aria-hidden="true">→</span></Link>
              : <><Link to="/entrar" className="botao grande">Criar conta <span aria-hidden="true">→</span></Link><Link to="/ranking" className="botao-sec grande">Ver o ranking</Link></>}
          </div>
        </div>
        <div className="heroi-lua entrada" style={{ '--d': '300ms' }}><LuaFases /></div>
        <p className="mono rolar" aria-hidden="true">Role <i /></p>
      </section>

      <div className="faixa" aria-hidden="true">
        <div className="faixa-trilho">{[0, 1].map((k) => <span key={k}>{FASES.map((f) => <b key={f}>{f}<i>●</i></b>)}</span>)}</div>
      </div>

      <section className="numeros">
        {[[40, ' luas', 'diária da creche'], [5, '', 'vagas por dia'], [30, ' noites', 'estadia máxima'], [20, '%', 'desconto com a Insígnia']].map(([v, suf, r], i) => (
          <Revelar key={r} atraso={i * 90} className="numero-item">
            <strong className="serif"><Contador valor={v} sufixo={suf} /></strong>
            <span className="mono">{r}</span>
          </Revelar>
        ))}
      </section>

      <section className="secoes">
        {[
          ['01', 'O Campo', 'Explore a colina, encontre lumis selvagens e lance orbes lunares num minigame de precisão. Cada espécie nova entra no Lumidex: o que você nunca viu fica só como silhueta. Só quem você captura pode entrar no time.', 'raiz', 7, '/capturar'],
          ['02', 'O Ginásio', 'Escolha um horário livre da Líder, leve um lumi do seu time e enfrente Selene. Ela atende de terça a sábado, das 14h às 17h. Só ela registra o resultado, e quem vence conquista a Insígnia Eclipse.', 'penumbra', 3, '/desafios'],
          ['03', 'A Creche', 'Reserve uma estadia por período, acompanhe o diário do lumi e veja-o ganhar um nível a cada noite. A equipe aprova, faz o check-in e o check-out.', 'mare', 4, '/creche'],
          ['04', 'Lendas e mistérios', 'A Vila guarda uma história em capítulos. Capture um lumi de cada tipo, vença a Líder, hospede um lumi na creche: cada passo abre uma lenda nova, e alguns capítulos terminam numa pergunta sem resposta.', 'nevoa', 6, '/lendas'],
          ['05', 'Raridades', 'Comuns e raros aparecem no campo. Míticos, lendários e divinos não: ninguém os captura. Só Selene os concede, em certas situações, a quem ela julgar digno.', 'lunar', 5, '/lumidex'],
        ].map(([n, t, d, tipo, id, to], i) => (
          <Revelar key={n} como="article" className="secao">
            <span className="mono secao-n">{n}</span>
            <div className="secao-corpo">
              <h2>{t}</h2>
              <p>{d}</p>
              <Link to={usuario ? to : '/entrar'} className="link-seta mono">Explorar <span aria-hidden="true">→</span></Link>
            </div>
            <div className="secao-placa"><Placa especieId={id} tipo={tipo} tamanho={120} legenda={i === 4 ? <><Insignia tamanho={14} /> Só pela Líder</> : undefined} /></div>
          </Revelar>
        ))}
      </section>
    </>
  );
}
