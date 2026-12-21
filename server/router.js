// Roteador mínimo: registra rotas com parâmetros (/api/reservas/:id), método e regras de acesso.
// opts: { auth: false } para rotas públicas; { papeis: ['equipe','lider'] } para restringir.
export function criarRoteador() {
  const rotas = [];
  const add = (metodo, padrao, handler, opts = {}) => {
    const nomes = [];
    const re = new RegExp('^' + padrao.replace(/:([a-z_]+)/gi, (_, n) => (nomes.push(n), '([^/]+)')) + '/?$');
    rotas.push({ metodo, re, nomes, handler, opts: { auth: true, ...opts } });
  };
  return {
    get: (p, h, o) => add('GET', p, h, o),
    post: (p, h, o) => add('POST', p, h, o),
    patch: (p, h, o) => add('PATCH', p, h, o),
    delete: (p, h, o) => add('DELETE', p, h, o),
    resolver(metodo, caminho) {
      let existe = false;
      for (const r of rotas) {
        const m = r.re.exec(caminho);
        if (!m) continue;
        existe = true;
        if (r.metodo !== metodo) continue;
        const params = {};
        r.nomes.forEach((n, i) => (params[n] = decodeURIComponent(m[i + 1])));
        return { handler: r.handler, opts: r.opts, params };
      }
      return existe ? { metodoNaoPermitido: true } : { naoEncontrado: true };
    },
  };
}
