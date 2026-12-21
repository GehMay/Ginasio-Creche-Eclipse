import { LuaFases } from '../efeitos.jsx';
import { useState } from 'react';
import { useNavigate, useLocation, Navigate } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { Aviso } from '../componentes.jsx';

export default function Entrar() {
  const { usuario, entrar } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [modo, setModo] = useState('entrar');
  const [f, setF] = useState({ nome: '', email: '', senha: '' });
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);
  if (usuario) return <Navigate to={loc.state?.de ?? '/time'} replace />;

  const enviar = async (e) => {
    e.preventDefault();
    setErro(''); setEnviando(true);
    try {
      await entrar(modo === 'entrar' ? '/auth/login' : '/auth/cadastro', modo === 'entrar' ? { email: f.email, senha: f.senha } : f);
      nav(loc.state?.de ?? '/time', { replace: true });
    } catch (err) { setErro(err.message); } finally { setEnviando(false); }
  };
  const campo = (k) => ({ value: f[k], onChange: (e) => setF({ ...f, [k]: e.target.value }) });

  return (
    <div className="entrar-grade">
    <div className="entrar-arte"><LuaFases /><p className="mono eyebrow"><span>Vila Lunária</span> Eclipse</p><h1>Entre na <em>noite</em> da Vila.</h1></div>
    <section className="cartao estreito">
      <div className="abas" role="tablist">
        <button role="tab" aria-selected={modo === 'entrar'} className={modo === 'entrar' ? 'ativo' : ''} onClick={() => setModo('entrar')}>Entrar</button>
        <button role="tab" aria-selected={modo === 'cadastro'} className={modo === 'cadastro' ? 'ativo' : ''} onClick={() => setModo('cadastro')}>Criar conta</button>
      </div>
      <form onSubmit={enviar} className="formulario">
        {modo === 'cadastro' && <label>Nome<input required minLength={2} maxLength={60} autoComplete="name" {...campo('nome')} /></label>}
        <label>E-mail<input type="email" required autoComplete="email" {...campo('email')} /></label>
        <label>Senha<input type="password" required minLength={modo === 'cadastro' ? 8 : 1} autoComplete={modo === 'entrar' ? 'current-password' : 'new-password'} {...campo('senha')} />
          {modo === 'cadastro' && <small className="mudo">Mínimo de 8 caracteres.</small>}</label>
        <Aviso erro={erro} />
        <button className="botao" disabled={enviando}>{enviando ? 'Aguarde…' : modo === 'entrar' ? 'Entrar' : 'Criar conta'}</button>
      </form>
    </section>
    </div>
  );
}
