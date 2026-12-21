export function loadConfig(env = process.env) {
  return {
    port: Number(env.PORT || 3000),
    databaseUrl: env.DATABASE_URL || 'postgresql://postgres@127.0.0.1:5432/eclipse',
    databaseSsl: env.DATABASE_SSL === 'true', // Supabase exige SSL
    segredo: env.SESSION_SECRET || 'dev-somente-local-troque-em-producao',
    producao: env.NODE_ENV === 'production',
    vagasPorDia: Number(env.CRECHE_VAGAS || 5),
    pokeapi: env.POKEAPI_URL || 'https://pokeapi.co/api/v2',
    liderEmail: env.LIDER_EMAIL || '',
    liderSenha: env.LIDER_SENHA || '',
    tokenHoras: 24 * 7,
  };
}
