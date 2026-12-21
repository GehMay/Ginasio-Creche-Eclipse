import { useEffect, useState } from 'react';
import { get } from '../api.js';
import { Carregando, Aviso, Vazio, Insignia, Cabeca } from '../componentes.jsx';

export default function Ranking() {
  const [r, setR] = useState(null);
  const [erro, setErro] = useState('');
  useEffect(() => { get('/ranking').then((x) => setR(x.ranking)).catch((e) => setErro(e.message)); }, []);
  if (!r) return erro ? <Aviso erro={erro} /> : <Carregando />;
  return (
    <>
      <Cabeca n="06" rotulo="Classificação" titulo={<>Quem já <em>enfrentou</em> Selene</>}>Ordenado por vitórias contra a Líder; no empate, vence quem precisou de menos desafios.</Cabeca>
      {r.length === 0 ? <Vazio>Ninguém desafiou a Líder ainda. Seja o primeiro!</Vazio> : (
        <div className="cartao tabela-wrap">
          <table className="tabela">
            <thead><tr><th>#</th><th>Treinador</th><th>Vitórias</th><th>Desafios</th><th>Estadias</th><th>Insígnia</th></tr></thead>
            <tbody>
              {r.map((x) => (
                <tr key={x.id} className={x.posicao === 1 ? 'primeiro' : ''}>
                  <td className="pos">{x.posicao}</td><td>{x.nome}</td><td>{x.vitorias}</td><td>{x.desafios}</td><td>{x.estadias}</td>
                  <td>{x.insignia ? <Insignia tamanho={26} /> : <span className="mudo">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
