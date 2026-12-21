import { useEffect, useState } from 'react';
import { get } from '../api.js';
import { Avatar, TipoBadge, Carregando, Aviso } from '../componentes.jsx';
import { TIPOS } from '../util.js';

const HABITATS = { lunar: 'raros', penumbra: 'cavernas', nevoa: 'campos', cristal: 'montanhas e terrenos acidentados', raiz: 'florestas', mare: 'mar e margens de água', engrenagem: 'cidades' };

export default function Tipos() {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { get('/tipos').then(setD).catch((e) => setErro(e.message)); }, []);
  if (!d) return erro ? <Aviso erro={erro} /> : <Carregando />;
  return (
    <>
      <h1>Os sete tipos</h1>
      <p className="mudo">Sistema de tipos original do projeto. O tipo de cada criatura é calculado pelo habitat (ou, sem habitat, pela cor) que a PokeAPI informa para a espécie. Cada tipo tem vantagem sobre os dois seguintes do ciclo.</p>
      <section className="grade tipos">
        {d.tipos.map((t, i) => (
          <article key={t.id} className="cartao tipo" style={{ borderColor: t.cor }}>
            <Avatar especieId={i} tipo={t.id} tamanho={84} />
            <h3>{t.nome}</h3>
            <p className="mudo pequeno">Habitats: {HABITATS[t.id]}</p>
            <p className="pequeno"><b>Forte contra:</b> {t.forte_contra.map((x) => <TipoBadge key={x} tipo={x} />)}</p>
            <p className="pequeno"><b>Fraco contra:</b> {t.fraco_contra.map((x) => <TipoBadge key={x} tipo={x} />)}</p>
            {d.tipos_da_lider.includes(t.id) && <p className="selo">Tipo da Líder Selene</p>}
          </article>
        ))}
      </section>
    </>
  );
}
