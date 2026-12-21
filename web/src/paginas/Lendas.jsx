import { useEffect, useState } from 'react';
import { get } from '../api.js';
import { Carregando, Aviso, Cabeca } from '../componentes.jsx';

export default function Lendas() {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  const [sel, setSel] = useState(null);
  useEffect(() => { get('/lendas').then((x) => { setD(x); setSel((s) => s ?? x.capitulos[0].id); }).catch((e) => setErro(e.message)); }, []);
  if (!d) return erro ? <Aviso erro={erro} /> : <Carregando />;
  const atual = d.capitulos.find((c) => c.id === sel);

  return (
    <>
      <Cabeca n="06" rotulo="Crônicas" titulo={<>Lendas e <em>mistérios</em></>}>A história da Vila Lunária não está toda à vista. Capture, hospede, vença e novos capítulos se abrem. {d.abertos} de {d.total} lidos.</Cabeca>
      <div className="lendas">
        <nav className="lendas-indice" aria-label="Capítulos">
          {d.capitulos.map((c) => (
            <button key={c.id} className={`${c.id === sel ? 'ativo' : ''} ${c.desbloqueado ? '' : 'trancado'}`} onClick={() => setSel(c.id)} aria-current={c.id === sel}>
              <span className="mono">{String(c.ordem).padStart(2, '0')}</span>
              <b>{c.desbloqueado ? c.titulo : '???'}</b>
              <em className="mono">{c.tipo === 'misterio' ? 'mistério' : 'lenda'}{c.desbloqueado ? '' : ' · trancado'}</em>
            </button>
          ))}
        </nav>
        <article className="lendas-leitura" key={atual.id}>
          <p className="mono eyebrow"><span>Capítulo {String(atual.ordem).padStart(2, '0')}</span> {atual.tipo === 'misterio' ? 'Mistério' : 'Lenda'}</p>
          {atual.desbloqueado ? (
            <>
              <h2>{atual.titulo}</h2>
              {atual.texto.map((p, i) => <p key={i} className={i === 0 ? 'abertura' : ''}>{p}</p>)}
              <blockquote className="misterio"><span className="mono">Pergunta em aberto</span>{atual.misterio}</blockquote>
            </>
          ) : (
            <>
              <h2>Capítulo trancado</h2>
              <p className="mudo">Algo neste capítulo ainda não foi revelado a você.</p>
              <blockquote className="misterio"><span className="mono">Como abrir</span>{atual.dica}</blockquote>
            </>
          )}
        </article>
      </div>
    </>
  );
}
