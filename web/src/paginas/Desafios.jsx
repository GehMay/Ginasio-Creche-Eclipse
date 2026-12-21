import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Avatar, StatusBadge, TipoBadge, Carregando, Aviso, Vazio, Insignia, Cabeca } from '../componentes.jsx';
import { nomeBonito, fmtDataHora, fmtHora, fmtDiaSemana } from '../util.js';

const DICAS = { vantagem: 'Boa escolha contra os tipos da Líder.', desvantagem: 'Cuidado: o tipo dessa criatura sofre contra a Líder.', neutra: 'Confronto equilibrado.' };

export default function Desafios() {
  const { usuario } = useAuth();
  const [time, setTime] = useState(null);
  const [horarios, setHorarios] = useState(null);
  const [meus, setMeus] = useState(null);
  const [criatura, setCriatura] = useState('');
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [tiposInfo, setTiposInfo] = useState(null);

  const carregar = async () => {
    try {
      const [t, h, m] = await Promise.all([get('/time'), get('/desafios/horarios'), get('/desafios')]);
      setTime(t.criaturas); setHorarios(h.horarios); setMeus(m.desafios);
      setCriatura((c) => c || t.criaturas.find((x) => !x.hospedada)?.id || '');
    } catch (e) { setErro(e.message); }
  };
  useEffect(() => { carregar(); get('/tipos').then(setTiposInfo).catch(() => {}); }, []);

  const porDia = useMemo(() => {
    const g = new Map();
    for (const h of horarios ?? []) { const k = fmtDiaSemana(h.inicio); g.set(k, [...(g.get(k) ?? []), h]); }
    return [...g.entries()].slice(0, 8);
  }, [horarios]);

  const agendar = async (h) => {
    setErro(''); setOk('');
    try { await post('/desafios', { criatura_id: Number(criatura), horario_id: h.id }); setOk(`Desafio marcado para ${fmtDataHora(h.inicio)}. Boa sorte!`); await carregar(); }
    catch (e) { setErro(e.message); }
  };
  const cancelar = async (id) => {
    try { await post(`/desafios/${id}/cancelar`); await carregar(); } catch (e) { setErro(e.message); }
  };

  if (!time || !horarios || !meus) return erro ? <Aviso erro={erro} /> : <Carregando />;
  const agendado = meus.find((d) => d.status === 'agendado');
  const escolhida = time.find((c) => String(c.id) === String(criatura));
  const dicaDe = (tipo) => {
    const t = tiposInfo?.tipos.find((x) => x.id === tipo);
    const lider = tiposInfo?.tipos_da_lider ?? [];
    if (!t) return 'neutra';
    if (t.forte_contra.some((x) => lider.includes(x))) return 'vantagem';
    if (t.fraco_contra.some((x) => lider.includes(x))) return 'desvantagem';
    return 'neutra';
  };

  return (
    <>
      <Cabeca n="03" rotulo="Ginásio" titulo={<>Desafie a <em>Líder</em></>}>Escolha uma criatura e um horário livre. Vencer rende a Insígnia Eclipse.</Cabeca>
      <section className="cartao lider">
        <Avatar especieId={5} tipo="lunar" tamanho={90} />
        <div className="grow">
          <h2>Líder Selene</h2>
          <p className="mudo">Especialista nos tipos <TipoBadge tipo="lunar" /> <TipoBadge tipo="penumbra" />. Atende de terça a sábado, das 14h às 17h.</p>
          {usuario.insignia ? <p className="selo"><Insignia tamanho={22} /> Você já tem a Insígnia Eclipse: 20% de desconto na creche.</p> : <p className="mudo pequeno">Vença a Líder para conquistar a Insígnia Eclipse.</p>}
        </div>
      </section>

      {time.length === 0 ? <Vazio>Monte seu <Link to="/time">time</Link> para desafiar a Líder.</Vazio> : (
        <section className="cartao">
          <h2>Agendar um desafio</h2>
          <label className="inline">Criatura
            <select value={criatura} onChange={(e) => setCriatura(e.target.value)}>
              {time.map((c) => <option key={c.id} value={c.id} disabled={c.hospedada}>{c.apelido || nomeBonito(c.nome)}{c.hospedada ? ' — hospedada, não pode lutar' : ''}</option>)}
            </select>
          </label>
          {escolhida && <p className="mudo pequeno">Tipo <TipoBadge tipo={escolhida.tipo} /> — {DICAS[dicaDe(escolhida.tipo)]}</p>}
          {agendado && <p className="aviso">Você já tem um desafio agendado para {fmtDataHora(agendado.inicio)}. Cancele-o para marcar outro.</p>}
          <Aviso erro={erro} />
          {ok && <p className="aviso ok" role="status">{ok}</p>}
          {porDia.length === 0 ? <Vazio>Nenhum horário livre no momento.</Vazio> : porDia.map(([dia, hs]) => (
            <div key={dia} className="dia-horarios">
              <h3 className="dia-titulo">{dia}</h3>
              <div className="chips">
                {hs.map((h) => <button key={h.id} className="chip" disabled={!!agendado || !criatura} onClick={() => agendar(h)}>{fmtHora(h.inicio)}</button>)}
              </div>
            </div>
          ))}
        </section>
      )}

      <h2>Meus desafios</h2>
      {meus.length === 0 ? <Vazio>Você ainda não desafiou a Líder.</Vazio> : (
        <div className="lista-cartoes">
          {meus.map((d) => (
            <article key={d.id} className="cartao linha-reserva">
              <div className="grow"><strong>{d.apelido || nomeBonito(d.especie)}</strong><p className="mudo pequeno">{fmtDataHora(d.inicio)} · {DICAS[d.dica]}</p></div>
              <StatusBadge status={d.status} tipo="desafio" />
              {d.status === 'agendado' && <button className="botao-sec perigo" onClick={() => cancelar(d.id)}>Cancelar</button>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
