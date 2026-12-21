import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { get, post, patch, del } from '../api.js';
import { TipoBadge, RaridadeBadge, Carregando, Aviso, Vazio, Cabeca, Placa } from '../componentes.jsx';
import { nomeBonito } from '../util.js';

export default function MeuTime() {
  const [dados, setDados] = useState(null);
  const [erro, setErro] = useState('');
  const [disp, setDisp] = useState([]);
  const [salvando, setSalvando] = useState(0);

  const carregar = async () => {
    try { const [d, x] = await Promise.all([get('/time'), get('/time/disponiveis')]); setDados(d); setDisp(x.disponiveis); }
    catch (e) { setErro(e.message); }
  };
  useEffect(() => { carregar(); }, []);

  const escalar = async (id) => {
    setErro(''); setSalvando(id);
    try { await post('/time', { especie_id: id }); await carregar(); } catch (err) { setErro(err.message); } finally { setSalvando(0); }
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
      <Cabeca n="01" rotulo={`Meu time · ${dados.criaturas.length}/${dados.limite}`} titulo={<>Seu <em>time</em></>}>Os lumis que você capturou e escalou para lutar ou descansar.</Cabeca>
      <section className="cartao">
        <h2>Lumis capturados</h2>
        {disp.length === 0 ? <p className="mudo">Você ainda não capturou nenhum lumi. <Link to="/capturar">Vá ao campo</Link> para começar.</p> : (
          <>
            <p className="mudo pequeno">Escale os lumis que você já capturou. Cada captura vale uma cópia no time.{cheio ? ' Seu time está cheio: remova um lumi para escalar outro.' : ''}</p>
            <div className="escalar">
              {disp.map((x) => (
                <div key={x.id} className="escalar-item">
                  <Placa especieId={x.id} tipo={x.tipo} tamanho={64} legenda={`Nº ${String(x.id).padStart(3, '0')}`} />
                  <strong>{nomeBonito(x.nome)}</strong>
                  <div className="linha"><TipoBadge tipo={x.tipo} /><RaridadeBadge raridade={x.raridade} /></div>
                  <button className="botao-sec" disabled={cheio || x.livres < 1 || salvando === x.id} onClick={() => escalar(x.id)}>{x.livres < 1 ? 'Todos no time' : `Escalar · ${x.livres} livre${x.livres > 1 ? 's' : ''}`}</button>
                </div>
              ))}
            </div>
          </>
        )}
        <Aviso erro={erro} />
      </section>

      {dados.criaturas.length === 0 ? <Vazio>Seu time está vazio. Escale um lumi capturado acima.</Vazio> : (
        <section className="grade cartoes-criaturas">
          {dados.criaturas.map((c) => (
            <article key={c.id} className="cartao criatura">
              <Placa especieId={c.especie_id} tipo={c.tipo} tamanho={104} />
              <h3>{c.apelido || nomeBonito(c.nome)}</h3>
              <p className="mudo pequeno">{c.apelido ? `${nomeBonito(c.nome)} · ` : ''}Espécie #{String(c.especie_id).padStart(3, '0')}</p>
              <div className="linha"><TipoBadge tipo={c.tipo} /><RaridadeBadge raridade={c.raridade} /><span className="nivel">Nível {c.nivel}</span></div>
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
