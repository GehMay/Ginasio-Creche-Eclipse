import { useEffect, useMemo, useState } from 'react';
import { get } from '../api.js';
import { Placa, TipoBadge, RaridadeBadge, Carregando, Aviso, Cabeca } from '../componentes.jsx';

const POR_PAGINA = 48;

export default function Lumidex() {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [pag, setPag] = useState(0);
  useEffect(() => { get('/lumidex').then(setD).catch((e) => setErro(e.message)); }, []);

  const itens = useMemo(() => (d?.itens ?? []).filter((i) => (filtro === 'todos' ? true : filtro === 'capturados' ? i.estado === 'capturado' : i.estado !== 'nao_visto')), [d, filtro]);
  useEffect(() => { setPag(0); }, [filtro]);
  if (!d) return erro ? <Aviso erro={erro} /> : <Carregando />;
  const paginas = Math.max(1, Math.ceil(itens.length / POR_PAGINA));
  const fatia = itens.slice(pag * POR_PAGINA, (pag + 1) * POR_PAGINA);
  const pct = d.total ? Math.round((d.capturados / d.total) * 100) : 0;

  return (
    <>
      <Cabeca n="03" rotulo="Lumidex" titulo={<>O registro dos <em>lumis</em></>}>Espécies que você nunca viu aparecem só como silhueta. Ao encontrar um lumi ele fica registrado; ao capturá-lo, ganha cor.</Cabeca>
      <section className="dex-resumo">
        <div><strong className="serif">{d.capturados}</strong><span className="mono">capturados</span></div>
        <div><strong className="serif">{d.vistos}</strong><span className="mono">vistos</span></div>
        <div><strong className="serif">{d.total}</strong><span className="mono">no registro</span></div>
        <div className="dex-barra" role="progressbar" aria-valuenow={pct} aria-valuemin="0" aria-valuemax="100" aria-label="Progresso do Lumidex"><i style={{ width: `${Math.max(pct, d.capturados ? 1 : 0)}%` }} /></div>
      </section>
      <div className="abas" role="tablist">
        {[['todos', 'Todos'], ['vistos', 'Vistos'], ['capturados', 'Capturados']].map(([k, n]) => (
          <button key={k} role="tab" aria-selected={filtro === k} className={filtro === k ? 'ativo' : ''} onClick={() => setFiltro(k)}>{n}</button>
        ))}
      </div>
      {fatia.length === 0 ? <p className="vazio">Nada aqui ainda. Vá ao campo e procure um lumi.</p> : (
        <section className="dex-grade">
          {fatia.map((i) => (
            <article key={i.id} className={`dex-item ${i.estado}`}>
              <Placa especieId={i.id} tipo={i.tipo ?? 'lunar'} tamanho={92} modo={i.estado === 'capturado' ? 'cor' : i.estado === 'visto' ? 'visto' : 'silhueta'} legenda={`Nº ${String(i.id).padStart(3, '0')}`} />
              <h3>{i.estado === 'nao_visto' ? '???' : i.nome}</h3>
              {i.estado !== 'nao_visto' && <div className="linha"><TipoBadge tipo={i.tipo} /><RaridadeBadge raridade={i.raridade} /></div>}
              {i.estado === 'visto' && <p className="mono mudo pequeno">visto, não capturado</p>}
              {i.estado === 'capturado' && i.capturas > 1 && <p className="mono mudo pequeno">×{i.capturas}</p>}
            </article>
          ))}
        </section>
      )}
      {paginas > 1 && (
        <nav className="paginacao" aria-label="Páginas do Lumidex">
          <button className="botao-sec" disabled={pag === 0} onClick={() => setPag(pag - 1)}>← Anterior</button>
          <span className="mono">Página {pag + 1} de {paginas}</span>
          <button className="botao-sec" disabled={pag >= paginas - 1} onClick={() => setPag(pag + 1)}>Próxima →</button>
        </nav>
      )}
    </>
  );
}
