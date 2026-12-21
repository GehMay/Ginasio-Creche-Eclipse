import { useState } from 'react';
import { patch } from '../api.js';
import { useAuth } from '../auth.jsx';
import { Aviso, Insignia, Cabeca } from '../componentes.jsx';
import { fmtData } from '../util.js';

const PAPEIS = { treinador: 'Treinador', equipe: 'Equipe da creche', lider: 'Líder do ginásio' };

export default function Perfil() {
  const { usuario, setUsuario } = useAuth();
  const [nome, setNome] = useState(usuario.nome);
  const [erro, setErro] = useState('');
  const [ok, setOk] = useState('');
  const [s, setS] = useState({ atual: '', nova: '' });
  const [msgSenha, setMsgSenha] = useState(null);
  const trocarSenha = async (e) => {
    e.preventDefault(); setMsgSenha(null);
    try { await patch('/me/senha', { senha_atual: s.atual, senha_nova: s.nova }); setS({ atual: '', nova: '' }); setMsgSenha({ ok: true, texto: 'Senha alterada.' }); }
    catch (err) { setMsgSenha({ ok: false, texto: err.message }); }
  };

  const salvar = async (e) => {
    e.preventDefault(); setErro(''); setOk('');
    try { const r = await patch('/me', { nome }); setUsuario(r.usuario); setOk('Perfil atualizado.'); } catch (err) { setErro(err.message); }
  };
  const tema = async (t) => {
    document.documentElement.dataset.theme = t; localStorage.setItem('eclipse_tema', t);
    try { const r = await patch('/me', { tema: t }); setUsuario(r.usuario); } catch (err) { setErro(err.message); }
  };

  return (
    <section className="cartao estreito">
      <Cabeca n="10" rotulo="Conta" titulo={<>Seu <em>perfil</em></>} />
      <p className="mudo">{usuario.email} · {PAPEIS[usuario.papel]}</p>
      {usuario.insignia && <p className="selo"><Insignia tamanho={28} /> Insígnia Eclipse conquistada em {fmtData(usuario.insignia.conquistada_em.slice(0, 10))}</p>}
      <form className="formulario" onSubmit={salvar}>
        <label>Nome<input required minLength={2} maxLength={60} value={nome} onChange={(e) => setNome(e.target.value)} /></label>
        <Aviso erro={erro} />
        {ok && <p className="aviso ok" role="status">{ok}</p>}
        <button className="botao">Salvar</button>
      </form>
      <h2>Senha</h2>
      <form className="formulario" onSubmit={trocarSenha}>
        <label>Senha atual<input type="password" required autoComplete="current-password" value={s.atual} onChange={(e) => setS({ ...s, atual: e.target.value })} /></label>
        <label>Nova senha<input type="password" required minLength={usuario.papel === 'treinador' ? 8 : 12} autoComplete="new-password" value={s.nova} onChange={(e) => setS({ ...s, nova: e.target.value })} /></label>
        {msgSenha && <p className={`aviso ${msgSenha.ok ? 'ok' : 'erro'}`} role="status">{msgSenha.texto}</p>}
        <button className="botao-sec">Trocar senha</button>
      </form>
      <h2>Tema</h2>
      <div className="linha">
        <button className={usuario.tema === 'escuro' ? 'botao' : 'botao-sec'} onClick={() => tema('escuro')}>Noite</button>
        <button className={usuario.tema === 'claro' ? 'botao' : 'botao-sec'} onClick={() => tema('claro')}>Dia</button>
      </div>
    </section>
  );
}
