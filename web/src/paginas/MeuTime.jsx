import { useEffect, useRef, useState } from 'react';
import { get, post, patch, del } from '../api.js';
import { Avatar, TipoBadge, Carregando, Aviso, Vazio, Cabeca, Placa } from '../componentes.jsx';
import { nomeBonito } from '../util.js';

function Busca({ onEscolher, desabilitado }) {
  const [q, setQ] = useState('');
  const [res, setRes] = useState([]);
  const [aberto, setAberto] = useState(false);
  const [erro, setErro] = useState('');
  const [ativo, setAtivo] = useState(-1);
  const cont = useRef();

  useEffect(() => {
    if (q.trim().length < 2) { setRes([]); return; }
    const h = setTimeout(async () => {
      try { setErro(''); setRes((await get(`/especies/busca?q=${encodeURIComponent(q.trim())}`)).resultados); setAberto(true); setAtivo(-1); }
      catch (e) { setErro(e.message); setRes([]); }
    }, 250);
    return () => clearTimeout(h);
  }, [q]);

  useEffect(() => {
    const fora = (e) => { if (!cont.current?.contains(e.target)) setAberto(false); };
    document.addEventListener('mousedown', fora);
    return () => document.removeEventListener('mousedown', fora);
  }, []);

  const escolher = (r) => { setQ(''); setRes([]); setAberto(false); onEscolher(r); };
  const teclas = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setAtivo((a) => Math.min(res.length - 1, a + 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setAtivo((a) => Math.max(0, a - 1)); }
    else if (e.key === 'Enter' && ativo >= 0) { e.preventDefault(); escolher(res[ativo]); }
    else if (e.key === 'Escape') setAberto(false);
  };

  return (
    <div className="busca" ref={cont}>
      <label htmlFor="busca-especie">Buscar espécie (PokeAPI)</label>
      <input id="busca-especie" role="combobox" aria-expanded={aberto} aria-controls="lista-especies" autoComplete="off" disabled={desabilitado}
        placeholder="Digite ao menos 2 letras…" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={teclas} onFocus={() => res.length && setAberto(true)} />
      {aberto && res.length > 0 && (
        <ul id="lista-especies" role="listbox" className="sugestoes">
          {res.map((r, i) => (
            <li key={r.id} role="option" aria-selected={i === ativo} className={i === ativo ? 'ativo' : ''} onMouseDown={() => escolher(r)}>
              <span>{nomeBonito(r.nome)}</span><small className="mudo">#{String(r.id).padStart(3, '0')}</small>
            </li>
          ))}
        </ul>
      )}
      {aberto && q.trim().length >= 2 && res.length === 0 && !erro && <p className="mudo pequeno">Nenhuma espécie encontrada.</p>}
      <Aviso erro={erro} />
    </div>
  );
}

export default function MeuTime() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [escolhida, setEscolhida] = useState(null);
  const [apelido, setApelido] = useState('');
  const [salvando, setSalvando] = useState(false);

  const carregar = () => get('/time').then(setDados).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, []);

  const adicionar = async (e) => {
    e.preventDefault();
    setErro(''); setSalvando(true);
    try { await post('/time', { especie_id: escolhida.id, apelido }); setEscolhida(null); setApelido(''); await carregar(); }
    catch (err) { setErro(err.message); } finally { setSalvando(false); }
  };
  const remover = async (c) => {
    if (!confirm(`Remover ${c.apelido || nomeBonito(c.nome)} do time?`)) return;
    try { await del(`/time/${c.id}`); await carregar(); } catch (err) { setErro(err.message); }
  };
  const renomear = async (c) => {
    const novo = prompt('Novo apelido (deixe vazio para remover):', c.apelido ?? '');
    if (novo === null) return;
    try { await patch(`/time/${c.id}`, { apelido: novo }); await carregar(); } catch (err) { setErro(err.message); }
  };

  if (!dados) return erro ? <Aviso erro={erro} /> : <Carregando />;
  const cheio = dados.criaturas.length >= dados.limite;

  return (
    <>
      <Cabeca n="01" rotulo={`Meu time · ${dados.criaturas.length}/${dados.limite}`} titulo={<>Seu <em>time</em></>}>Busque espécies na PokeAPI e monte o grupo que vai lutar ou descansar.</Cabeca>
      <section className="cartao com-busca">
        <Busca onEscolher={setEscolhida} desabilitado={cheio} />
        {cheio && <p className="mudo">Seu time está cheio. Remova uma criatura para adicionar outra.</p>}
        {escolhida && (
          <form className="linha-form" onSubmit={adicionar}>
            <strong>{nomeBonito(escolhida.nome)} <small className="mudo">#{String(escolhida.id).padStart(3, '0')}</small></strong>
            <label className="inline">Apelido (opcional)<input maxLength={30} value={apelido} onChange={(e) => setApelido(e.target.value)} /></label>
            <button className="botao" disabled={salvando}>{salvando ? 'Adicionando…' : 'Adicionar ao time'}</button>
            <button type="button" className="botao-sec" onClick={() => setEscolhida(null)}>Cancelar</button>
          </form>
        )}
        <Aviso erro={erro} />
      </section>

      {dados.criaturas.length === 0 ? <Vazio>Seu time está vazio. Busque uma espécie acima para começar.</Vazio> : (
        <section className="grade cartoes-criaturas">
          {dados.criaturas.map((c) => (
            <article key={c.id} className="cartao criatura">
              <Placa especieId={c.especie_id} tipo={c.tipo} tamanho={104} />
              <h3>{c.apelido || nomeBonito(c.nome)}</h3>
              <p className="mudo pequeno">{c.apelido ? `${nomeBonito(c.nome)} · ` : ''}Espécie #{String(c.especie_id).padStart(3, '0')}</p>
              <div className="linha"><TipoBadge tipo={c.tipo} /><span className="nivel">Nível {c.nivel}</span></div>
              {c.hospedada && <p className="selo">Hospedada na creche</p>}
              <div className="linha botoes-peq">
                <button className="botao-sec" onClick={() => renomear(c)}>Apelido</button>
                <button className="botao-sec perigo" onClick={() => remover(c)}>Remover</button>
              </div>
            </article>
          ))}
        </section>
      )}
    </>
  );
}
