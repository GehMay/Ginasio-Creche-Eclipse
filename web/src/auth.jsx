import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { get, post, token } from './api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  const [pronto, setPronto] = useState(false);

  const atualizar = useCallback(async () => {
    if (!token.ler()) { setUsuario(null); return null; }
    try {
      const { usuario: u } = await get('/me');
      setUsuario(u);
      return u;
    } catch {
      token.limpar();
      setUsuario(null);
      return null;
    }
  }, []);

  useEffect(() => { atualizar().finally(() => setPronto(true)); }, [atualizar]);

  useEffect(() => { document.documentElement.dataset.theme = usuario?.tema ?? localStorage.getItem('eclipse_tema') ?? 'escuro'; }, [usuario]);

  const entrar = async (caminho, corpo) => {
    const r = await post(caminho, corpo);
    token.salvar(r.token);
    setUsuario(r.usuario);
  };
  const sair = () => { token.limpar(); setUsuario(null); };
  const ehEquipe = usuario?.papel === 'equipe' || usuario?.papel === 'lider';

  return <Ctx.Provider value={{ usuario, pronto, entrar, sair, atualizar, ehEquipe, setUsuario }}>{children}</Ctx.Provider>;
}
