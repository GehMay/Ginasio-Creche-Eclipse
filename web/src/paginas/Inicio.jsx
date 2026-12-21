import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Avatar, Insignia } from '../componentes.jsx';

export default function Inicio() {
  const { usuario } = useAuth();
  return (
    <>
      <section className="heroi">
        <div className="heroi-criaturas" aria-hidden="true">
          <Avatar especieId={3} tipo="penumbra" tamanho={130} />
          <Avatar especieId={4} tipo="mare" tamanho={150} />
          <Avatar especieId={5} tipo="lunar" tamanho={130} />
        </div>
        <h1>Ginásio &amp; Creche <span className="gradiente">Eclipse</span></h1>
        <p className="lead">Na Vila Lunária, a Líder <strong>Selene</strong> cuida de um ginásio e de uma creche para as criaturas dos treinadores. Monte seu time, hospede quem precisa descansar e desafie a Líder para conquistar a <strong>Insígnia Eclipse</strong>.</p>
        <div className="botoes">
          {usuario ? <Link to="/time" className="botao grande">Ir para Meu Time</Link>
            : <><Link to="/entrar" className="botao grande">Criar conta</Link><Link to="/ranking" className="botao-sec grande">Ver o ranking</Link></>}
        </div>
      </section>

      <section className="grade tres">
        <article className="cartao">
          <h2>O Ginásio</h2>
          <p>Escolha um horário livre da Líder, leve uma criatura do seu time e enfrente Selene. Quem vence conquista a Insígnia Eclipse.</p>
        </article>
        <article className="cartao">
          <h2>A Creche</h2>
          <p>Reserve uma estadia por período, acompanhe o diário da sua criatura e veja-a ganhar níveis enquanto descansa.</p>
        </article>
        <article className="cartao">
          <h2>As regras se cruzam</h2>
          <ul className="lista-regras">
            <li>Criatura hospedada <b>não luta</b>.</li>
            <li>Cada noite na creche rende <b>1 nível</b>.</li>
            <li>Quem vence ganha <b>20% de desconto</b> <Insignia tamanho={20} /></li>
          </ul>
        </article>
      </section>
    </>
  );
}
