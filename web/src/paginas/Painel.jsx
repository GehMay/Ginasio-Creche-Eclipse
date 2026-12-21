import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post } from '../api.js';
import { useAuth } from '../auth.jsx';
import { StatusBadge, Carregando, Aviso, Vazio, Cabeca } from '../componentes.jsx';
import { nomeBonito, fmtData, fmtDataHora, luas } from '../util.js';

const ACOES_RESERVA = {
  pendente: [['aprovar', 'Aprovar'], ['recusar', 'Recusar']],
  aprovada: [['checkin', 'Check-in']],
  em_estadia: [['checkout', 'Check-out']],
};

function Resumo({ r }) {
  const itens = [
    ['Reservas pendentes', r.reservas_pendentes], ['Em estadia agora', r.em_estadia], ['Vagas hoje', `${r.ocupadas_hoje}/${r.vagas_por_dia}`],
    ['Desafios hoje', r.desafios_hoje], ['Desafios agendados', r.desafios_agendados], ['Vitórias / derrotas', `${r.vitorias} / ${r.derrotas}`],
    ['Insígnias entregues', r.insignias], ['Treinadores', r.treinadores], ['Receita da creche', luas(r.receita_luas)],
  ];
  return (
    <section className="resumo" aria-label="Resumo">
      {itens.map(([nome, v]) => <div key={nome} className="numero"><strong>{v}</strong><span>{nome}</span></div>)}
    </section>
  );
}

export default function Painel() {
  const { usuario } = useAuth();
  const ehLider = usuario.papel === 'lider';
  const [aba, setAba] = useState('reservas');
  const [resumo, setResumo] = useState(null);
  const [reservas, setReservas] = useState(null);
  const [desafios, setDesafios] = useState(null);
  const [filtro, setFiltro] = useState('');
  const [erro, setErro] = useState('');
  const [msg, setMsg] = useState('');
  const [email, setEmail] = useState('');

  const carregar = async () => {
    try {
      const [s, r, d] = await Promise.all([get('/painel/resumo'), get(`/reservas?todas=1${filtro ? `&status=${filtro}` : ''}`), get('/desafios?todos=1')]);
      setResumo(s.resumo); setReservas(r.reservas); setDesafios(d.desafios);
    } catch (e) { setErro(e.message); }
  };
  useEffect(() => { carregar(); }, [filtro]);

  const agir = async (caminho, corpo) => {
    setErro(''); setMsg('');
    try { const r = await post(caminho, corpo); await carregar(); return r; } catch (e) { setErro(e.message); }
  };

  if (!resumo) return erro ? <Aviso erro={erro} /> : <Carregando />;

  return (
    <>
      <Cabeca n="04" rotulo="Administração" titulo={<>Painel {ehLider ? 'da ' : 'da '}<em>{ehLider ? 'Líder' : 'equipe'}</em></>} />
      <Resumo r={resumo} />
      <Aviso erro={erro} />
      {msg && <p className="aviso ok" role="status">{msg}</p>}
      <div className="abas" role="tablist">
        {[['reservas', 'Reservas'], ['desafios', 'Desafios'], ...(ehLider ? [['agenda', 'Agenda e equipe']] : [])].map(([k, n]) => (
          <button key={k} role="tab" aria-selected={aba === k} className={aba === k ? 'ativo' : ''} onClick={() => setAba(k)}>{n}</button>
        ))}
      </div>

      {aba === 'reservas' && (
        <>
          <label className="inline">Filtrar por status
            <select value={filtro} onChange={(e) => setFiltro(e.target.value)}>
              <option value="">Todos</option>
              {['pendente', 'aprovada', 'em_estadia', 'finalizada', 'recusada', 'cancelada'].map((s) => <option key={s} value={s}>{s.replace('_', ' ')}</option>)}
            </select>
          </label>
          {!reservas ? <Carregando /> : reservas.length === 0 ? <Vazio>Nenhuma reserva.</Vazio> : (
            <div className="lista-cartoes">
              {reservas.map((r) => (
                <article key={r.id} className="cartao linha-reserva">
                  <div className="grow">
                    <strong>{r.apelido || nomeBonito(r.especie)}</strong> <span className="mudo">de {r.treinador}</span>
                    <p className="mudo pequeno">{fmtData(r.entrada)} → {fmtData(r.saida)} · {luas(r.valor_total)}</p>
                  </div>
                  <StatusBadge status={r.status} />
                  {(ACOES_RESERVA[r.status] ?? []).map(([a, n]) => <button key={a} className={a === 'recusar' ? 'botao-sec perigo' : 'botao'} onClick={() => agir(`/reservas/${r.id}/${a}`)}>{n}</button>)}
                  <Link className="botao-sec" to={`/estadia/${r.id}`}>Estadia</Link>
                </article>
              ))}
            </div>
          )}
        </>
      )}

      {aba === 'desafios' && (
        !desafios ? <Carregando /> : desafios.length === 0 ? <Vazio>Nenhum desafio.</Vazio> : (
          <div className="lista-cartoes">
            {desafios.map((d) => (
              <article key={d.id} className="cartao linha-reserva">
                <div className="grow"><strong>{d.treinador}</strong> <span className="mudo">com {d.apelido || nomeBonito(d.especie)}</span><p className="mudo pequeno">{fmtDataHora(d.inicio)}</p></div>
                <StatusBadge status={d.status} tipo="desafio" />
                {d.status === 'agendado' && ehLider && (
                  <>
                    <button className="botao" onClick={async () => { const r = await agir(`/desafios/${d.id}/resultado`, { resultado: 'vitoria' }); if (r?.insignia_nova) setMsg(`${d.treinador} conquistou a Insígnia Eclipse!`); }}>Vitória do treinador</button>
                    <button className="botao-sec" onClick={() => agir(`/desafios/${d.id}/resultado`, { resultado: 'derrota' })}>Derrota</button>
                  </>
                )}
                {d.status === 'agendado' && <button className="botao-sec perigo" onClick={() => agir(`/desafios/${d.id}/cancelar`)}>Cancelar</button>}
              </article>
            ))}
          </div>
        )
      )}

      {aba === 'agenda' && ehLider && (
        <div className="duas-colunas">
          <section className="cartao">
            <h2>Agenda da Líder</h2>
            <p className="mudo">Gera os horários (terça a sábado, 14h–17h) para as próximas duas semanas. Horários já existentes são mantidos.</p>
            <button className="botao" onClick={async () => { const r = await agir('/lider/horarios/gerar', { dias: 14 }); if (r) setMsg(`${r.criados} horário(s) criado(s).`); }}>Gerar horários</button>
          </section>
          <section className="cartao">
            <h2>Equipe</h2>
            <form className="formulario" onSubmit={async (e) => { e.preventDefault(); const r = await agir('/lider/equipe', { email }); if (r) { setMsg(`${r.usuario.nome} agora faz parte da equipe.`); setEmail(''); } }}>
              <label>E-mail do treinador<input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} /></label>
              <button className="botao">Promover a equipe</button>
            </form>
          </section>
        </div>
      )}
    </>
  );
}
