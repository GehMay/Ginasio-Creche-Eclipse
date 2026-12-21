import { Routes, Route, NavLink, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { patch } from './api.js';
import { Carregando } from './componentes.jsx';
import { Ceu } from './efeitos.jsx';
import Inicio from './paginas/Inicio.jsx';
import Entrar from './paginas/Entrar.jsx';
import MeuTime from './paginas/MeuTime.jsx';
import Creche from './paginas/Creche.jsx';
import Estadia from './paginas/Estadia.jsx';
import Desafios from './paginas/Desafios.jsx';
import Ranking from './paginas/Ranking.jsx';
import Tipos from './paginas/Tipos.jsx';
import Painel from './paginas/Painel.jsx';
import Perfil from './paginas/Perfil.jsx';
import Capturar from './paginas/Capturar.jsx';
import Lumidex from './paginas/Lumidex.jsx';
import Lendas from './paginas/Lendas.jsx';

function Privada({ children, equipe = false }) {
  const { usuario, pronto, ehEquipe } = useAuth();
  const loc = useLocation();
  if (!pronto) return <Carregando />;
  if (!usuario) return <Navigate to="/entrar" state={{ de: loc.pathname }} replace />;
  if (equipe && !ehEquipe) return <Navigate to="/" replace />;
  return children;
}

function Cabecalho() {
  const { usuario, sair, ehEquipe, setUsuario } = useAuth();
  const alternarTema = async () => {
    const novo = document.documentElement.dataset.theme === 'claro' ? 'escuro' : 'claro';
    document.documentElement.dataset.theme = novo;
    localStorage.setItem('eclipse_tema', novo);
    if (usuario) { try { const r = await patch('/me', { tema: novo }); setUsuario(r.usuario); } catch { /* o tema já mudou localmente */ } }
  };
  const link = ({ isActive }) => (isActive ? 'ativo' : undefined);
  return (
    <header className="cabecalho">
      <Link to="/" className="marca" aria-label="Ginásio & Creche Eclipse — início">
        <span className="lua" aria-hidden="true" />
        <span className="marca-nome">Eclipse<small className="mono">Ginásio &amp; Creche</small></span>
      </Link>
      <nav aria-label="Principal" className="nav">
        {usuario && <NavLink to="/time" className={link}>Meu Time</NavLink>}
        {usuario && <NavLink to="/capturar" className={link}>Capturar</NavLink>}
        {usuario && <NavLink to="/lumidex" className={link}>Lumidex</NavLink>}
        {usuario && <NavLink to="/creche" className={link}>Creche</NavLink>}
        {usuario && <NavLink to="/desafios" className={link}>Desafios</NavLink>}
        {usuario && <NavLink to="/lendas" className={link}>Lendas</NavLink>}
        <NavLink to="/ranking" className={link}>Ranking</NavLink>
        <NavLink to="/tipos" className={link}>Tipos</NavLink>
        {ehEquipe && <NavLink to="/painel" className={link}>Painel</NavLink>}
      </nav>
      <div className="acoes">
        <button className="icone" onClick={alternarTema} aria-label="Alternar tema claro/escuro" title="Alternar tema"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.6"/><path d="M12 3.5a8.5 8.5 0 0 0 0 17z" fill="currentColor"/></svg></button>
        {usuario ? (
          <>
            <Link to="/perfil" className="usuario">{usuario.nome.split(' ')[0]}</Link>
            <button className="botao-sec" onClick={sair}>Sair</button>
          </>
        ) : (
          <Link to="/entrar" className="botao">Entrar</Link>
        )}
      </div>
    </header>
  );
}

export default function App() {
  const loc = useLocation();
  return (
    <>
      <Ceu />
      <Cabecalho />
      <main className="conteudo" key={loc.pathname}>
        <Routes location={loc}>
          <Route path="/" element={<Inicio />} />
          <Route path="/entrar" element={<Entrar />} />
          <Route path="/ranking" element={<Ranking />} />
          <Route path="/tipos" element={<Tipos />} />
          <Route path="/time" element={<Privada><MeuTime /></Privada>} />
          <Route path="/capturar" element={<Privada><Capturar /></Privada>} />
          <Route path="/lumidex" element={<Privada><Lumidex /></Privada>} />
          <Route path="/lendas" element={<Privada><Lendas /></Privada>} />
          <Route path="/creche" element={<Privada><Creche /></Privada>} />
          <Route path="/estadia/:id" element={<Privada><Estadia /></Privada>} />
          <Route path="/desafios" element={<Privada><Desafios /></Privada>} />
          <Route path="/painel" element={<Privada equipe><Painel /></Privada>} />
          <Route path="/perfil" element={<Privada><Perfil /></Privada>} />
          <Route path="*" element={<p className="vazio">Página não encontrada. <Link to="/">Voltar ao início</Link></p>} />
        </Routes>
      </main>
      <footer className="rodape">
        <div className="rodape-topo">
          <span className="marca-nome">Eclipse<small className="mono">Vila Lunária</small></span>
          <p className="mono">Projeto de estudo · feito com React, Node e PostgreSQL</p>
        </div>
        <p>Projeto de fã, sem fins lucrativos, criado para estudo e inspirado nos jogos e na série Pokémon. Não é afiliado, patrocinado nem aprovado por The Pokémon Company, Nintendo, Game Freak ou Creatures. Pokémon e nomes relacionados são marcas de seus respectivos donos. Todas as ilustrações são originais.</p>
        <p lang="en">Unofficial fan project for study purposes, inspired by the Pokémon games and series. Not affiliated with, sponsored or endorsed by The Pokémon Company, Nintendo, Game Freak or Creatures. Pokémon and related names are trademarks of their respective owners. All illustrations are original.</p>
      </footer>
    </>
  );
}
