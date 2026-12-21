import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { get, post } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Avatar, StatusBadge, TipoBadge, Carregando, Aviso } from '../componentes.jsx';
import { nomeBonito, fmtData, fmtDataHora, luas } from '../util.js';

const ETAPAS = [['pendente', 'Pedido'], ['aprovada', 'Aprovada'], ['em_estadia', 'Hospedada'], ['finalizada', 'Concluída']];

export default function Estadia() {
  const { id } = useParams();
  const { ehEquipe } = useAuth();
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  const [texto, setTexto] = useState('');

  const carregar = () => get(`/reservas/${id}`).then(setD).catch((e) => setErro(e.message));
  useEffect(() => { carregar(); }, [id]);

  if (!d) return erro ? <><Aviso erro={erro} /><Link to="/creche">Voltar</Link></> : <Carregando />;
  const r = d.reserva;
  const idx = ETAPAS.findIndex(([s]) => s === r.status);
  const encerrada = ['recusada', 'cancelada'].includes(r.status);

  const anotar = async (e) => {
    e.preventDefault();
    try { await post(`/reservas/${id}/diario`, { texto }); setTexto(''); await carregar(); } catch (err) { setErro(err.message); }
  };

  return (
    <>
      <p><Link to={ehEquipe ? '/painel' : '/creche'}>← Voltar</Link></p>
      <section className="cartao estadia-topo">
        <Avatar especieId={r.especie_id} tipo={r.tipo} tamanho={120} />
        <div className="grow">
          <h1>{r.apelido || nomeBonito(r.especie)}</h1>
          <div className="linha"><TipoBadge tipo={r.tipo} /><StatusBadge status={r.status} /></div>
          <p className="mudo">{fmtData(r.entrada)} → {fmtData(r.saida)} · {luas(r.valor_total)}{r.desconto_pct > 0 && ` (desconto de ${r.desconto_pct}%)`}</p>
          {r.status === 'finalizada' && <p className="selo">+{r.niveis_ganhos} nível(is) ganho(s) nesta estadia</p>}
        </div>
      </section>

      {!encerrada && (
        <ol className="etapas" aria-label="Andamento da estadia">
          {ETAPAS.map(([s, nome], i) => <li key={s} className={i < idx ? 'feita' : i === idx ? 'atual' : ''}><span>{i + 1}</span>{nome}</li>)}
        </ol>
      )}

      <h2>Diário da estadia</h2>
      {ehEquipe && r.status === 'em_estadia' && (
        <form className="linha-form cartao" onSubmit={anotar}>
          <input aria-label="Nova anotação" required maxLength={500} placeholder="Como foi o dia da criatura?" value={texto} onChange={(e) => setTexto(e.target.value)} />
          <button className="botao">Anotar</button>
        </form>
      )}
      <Aviso erro={erro} />
      <ol className="diario">
        {d.diario.map((e) => (
          <li key={e.id}><time>{fmtDataHora(e.criado_em)}</time><p>{e.texto}</p><small className="mudo">— {e.autor}</small></li>
        ))}
        {d.diario.length === 0 && <li className="mudo">Ainda não há anotações.</li>}
      </ol>
    </>
  );
}
