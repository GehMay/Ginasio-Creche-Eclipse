import { useEffect, useState } from 'react';
import { get } from '../api.js';
import { Avatar, TipoBadge, Carregando, Aviso, Cabeca, Placa } from '../componentes.jsx';
import { TIPOS } from '../util.js';

const HABITATS = { lunar: 'raros', penumbra: 'cavernas', nevoa: 'campos', cristal: 'montanhas e terrenos acidentados', raiz: 'florestas', mare: 'mar e margens de água', engrenagem: 'cidades' };

export default function Tipos() {
  const [d, setD] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { get('/tipos').then(setD).catch((e) => setErro(e.message)); }, []);
  if (!d) return erro ? <Aviso erro={erro} /> : <Carregando />;
  return (
    <>
      <Cabeca n="08" rotulo="Compêndio" titulo={<>Os sete <em>tipos</em></>}>Sistema original do projeto. O tipo vem do habitat (ou, sem habitat, da cor) que a PokeAPI informa. Cada tipo tem vantagem sobre os dois seguintes do ciclo.</Cabeca>
      <section className="grade tipos">
        {d.tipos.map((t, i) => (
          <article key={t.id} className="cartao tipo" style={{ '--tipo': t.cor }}>
            <Placa especieId={i} tipo={t.id} tamanho={84} legenda={`Tipo ${String(i + 1).padStart(2, '0')}`} />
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
