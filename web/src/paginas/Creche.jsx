import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../api.js';
import { Avatar, StatusBadge, Carregando, Aviso, Vazio, Cabeca } from '../componentes.jsx';
import { nomeBonito, hojeLocal, somaDias, fmtData, luas } from '../util.js';

function Calendario({ mes, setMes }) {
  const [cal, setCal] = useState(null);
  useEffect(() => { setCal(null); get(`/creche/calendario?mes=${mes}`).then(setCal).catch(() => setCal({ dias: [], vagas: 0, erro: true })); }, [mes]);
  const [a, m] = mes.split('-').map(Number);
  const ir = (d) => { const x = new Date(Date.UTC(a, m - 1 + d, 1)); setMes(x.toISOString().slice(0, 7)); };
  const nomeMes = new Date(Date.UTC(a, m - 1, 1)).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  const inicio = new Date(Date.UTC(a, m - 1, 1)).getUTCDay();
  return (
    <div className="calendario">
      <div className="cal-topo">
        <button className="icone" onClick={() => ir(-1)} aria-label="Mês anterior">‹</button>
        <strong>{nomeMes}</strong>
        <button className="icone" onClick={() => ir(1)} aria-label="Próximo mês">›</button>
      </div>
      <div className="cal-grade" role="grid" aria-label={`Ocupação da creche em ${nomeMes}`}>
        {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} className="cal-sem" aria-hidden="true">{d}</span>)}
        {Array.from({ length: inicio }).map((_, i) => <span key={`v${i}`} />)}
        {cal?.dias.map((d) => {
          const nivel = d.livres === 0 ? 'lotado' : d.ocupadas === 0 ? 'livre' : 'parcial';
          return <span key={d.dia} role="gridcell" className={`cal-dia ${nivel}`} title={`${fmtData(d.dia)}: ${d.livres} vaga(s) livre(s) de ${cal.vagas}`}>{Number(d.dia.slice(8))}</span>;
        })}
      </div>
      {!cal && <Carregando />}
      <p className="legenda"><i className="cal-dia livre" /> livre <i className="cal-dia parcial" /> parcial <i className="cal-dia lotado" /> lotado</p>
    </div>
  );
}

export default function Creche() {
  const [time, setTime] = useState(null);
  const [reservas, setReservas] = useState(null);
  const [info, setInfo] = useState(null);
  const [f, setF] = useState({ criatura_id: '', entrada: somaDias(hojeLocal(), 1), saida: somaDias(hojeLocal(), 4) });
  const [orc, setOrc] = useState(null);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [mes, setMes] = useState(hojeLocal().slice(0, 7));
  const [enviando, setEnviando] = useState(false);

  const carregar = async () => {
    try {
      const [t, r, i] = await Promise.all([get('/time'), get('/reservas'), get('/creche/info')]);
      setTime(t.criaturas); setReservas(r.reservas); setInfo(i);
      setF((x) => ({ ...x, criatura_id: x.criatura_id || t.criaturas[0]?.id || '' }));
    } catch (e) { setErro(e.message); }
  };
  useEffect(() => { carregar(); }, []);

  useEffect(() => {
    setOrc(null);
    if (!f.entrada || !f.saida) return;
    const h = setTimeout(() => post('/creche/orcamento', { entrada: f.entrada, saida: f.saida }).then((r) => setOrc(r.orcamento)).catch(() => setOrc(null)), 250);
    return () => clearTimeout(h);
  }, [f.entrada, f.saida]);

  const reservar = async (e) => {
    e.preventDefault();
    setErro(''); setOk(''); setEnviando(true);
    try { await post('/reservas', { ...f, criatura_id: Number(f.criatura_id) }); setOk('Reserva enviada! A equipe vai analisar o pedido.'); await carregar(); setMes(f.entrada.slice(0, 7)); }
    catch (err) { setErro(err.message); } finally { setEnviando(false); }
  };
  const cancelar = async (id) => {
    if (!confirm('Cancelar esta reserva?')) return;
    try { await post(`/reservas/${id}/cancelar`); await carregar(); } catch (err) { setErro(err.message); }
  };

  if (!time || !reservas || !info) return erro ? <Aviso erro={erro} /> : <Carregando />;

  return (
    <>
      <Cabeca n="02" rotulo="Creche" titulo={<>Descanso sob a <em>lua cheia</em></>}>Reserve uma estadia, acompanhe o diário e veja a ocupação dos próximos dias.</Cabeca>
      <p className="mudo">Diária de {luas(info.diaria)} · {info.vagas_por_dia} vagas por dia · até {info.max_noites} noites. Estadias de 7 noites ou mais ganham {info.desconto_semana_pct}% de desconto e quem tem a Insígnia Eclipse ganha mais {info.desconto_insignia_pct}% (teto de {info.desconto_maximo_pct}%).</p>
      <div className="duas-colunas">
        <section className="cartao">
          <h2>Nova reserva</h2>
          {time.length === 0 ? <Vazio>Adicione uma criatura ao <Link to="/time">seu time</Link> para reservar.</Vazio> : (
            <form className="formulario" onSubmit={reservar}>
              <label>Criatura
                <select value={f.criatura_id} onChange={(e) => setF({ ...f, criatura_id: e.target.value })}>
                  {time.map((c) => <option key={c.id} value={c.id}>{c.apelido || nomeBonito(c.nome)} (nível {c.nivel})</option>)}
                </select>
              </label>
              <div className="linha-dupla">
                <label>Entrada<input type="date" required min={hojeLocal()} value={f.entrada} onChange={(e) => setF({ ...f, entrada: e.target.value })} /></label>
                <label>Saída<input type="date" required min={somaDias(f.entrada || hojeLocal(), 1)} value={f.saida} onChange={(e) => setF({ ...f, saida: e.target.value })} /></label>
              </div>
              {orc && (
                <div className="orcamento" aria-live="polite">
                  <span>{orc.noites} noite(s) × {luas(info.diaria)} = {luas(orc.bruto)}</span>
                  {orc.descontoPct > 0 && <span>Desconto de {orc.descontoPct}%</span>}
                  <strong>Total: {luas(orc.total)}</strong>
                </div>
              )}
              <Aviso erro={erro} />
              {ok && <p className="aviso ok" role="status">{ok}</p>}
              <button className="botao" disabled={enviando}>{enviando ? 'Enviando…' : 'Reservar'}</button>
            </form>
          )}
        </section>
        <section className="cartao">
          <h2>Ocupação</h2>
          <Calendario mes={mes} setMes={setMes} />
        </section>
      </div>

      <h2>Minhas reservas</h2>
      {reservas.length === 0 ? <Vazio>Você ainda não tem reservas.</Vazio> : (
        <div className="lista-cartoes">
          {reservas.map((r) => (
            <article key={r.id} className="cartao linha-reserva">
              <Avatar especieId={r.especie_id} tipo={r.tipo} tamanho={64} flutuar={false} />
              <div className="grow">
                <strong>{r.apelido || nomeBonito(r.especie)}</strong>
                <p className="mudo pequeno">{fmtData(r.entrada)} → {fmtData(r.saida)} · {luas(r.valor_total)}{r.desconto_pct > 0 && ` (−${r.desconto_pct}%)`}</p>
              </div>
              <StatusBadge status={r.status} />
              <Link className="botao-sec" to={`/estadia/${r.id}`}>Abrir</Link>
              {['pendente', 'aprovada'].includes(r.status) && <button className="botao-sec perigo" onClick={() => cancelar(r.id)}>Cancelar</button>}
            </article>
          ))}
        </div>
      )}
    </>
  );
}
