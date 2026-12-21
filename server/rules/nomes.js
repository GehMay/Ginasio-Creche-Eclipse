/** Nomes ORIGINAIS das espécies: gerados a partir do número, sem usar o nome oficial.
 *  Determinísticos e únicos (mapeamento bijetor) para números menores que 10000. */
const INICIOS = ['b', 'd', 'f', 'g', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'z', 'br', 'fl', 'gr', 'pl', 'tr', 'cr', 'k'];
const VOGAIS = ['a', 'e', 'i', 'o', 'u'];
const FINAIS = ['', '', 'n', 'l', 'ra', 'x'];

const silaba = (i) => INICIOS[i % 20] + VOGAIS[Math.floor(i / 20) % 5];

export function nomeOriginal(id) {
  const n = Number(id);
  const idx = (n * 7919) % 10000; // 7919 é primo e coprimo de 10000: dois números diferentes nunca colidem
  const nome = silaba(idx % 100) + silaba(Math.floor(idx / 100)) + FINAIS[n % 6];
  return nome.charAt(0).toUpperCase() + nome.slice(1);
}
