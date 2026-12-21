export const nomeBonito = (slug = '') => slug.split('-').map((p) => p.charAt(0).toUpperCase() + p.slice(1)).join(' ');

export const TIPOS = {
  lunar: { nome: 'Lunar', cor: '#D9DEF5', texto: '#1b0c3a' },
  penumbra: { nome: 'Penumbra', cor: '#5B4B8A', texto: '#fff' },
  nevoa: { nome: 'Névoa', cor: '#7FD6D0', texto: '#0b2a2a' },
  cristal: { nome: 'Cristal', cor: '#E58AD0', texto: '#3a0b2e' },
  raiz: { nome: 'Raiz', cor: '#6CCB7A', texto: '#0b2a12' },
  mare: { nome: 'Maré', cor: '#3F8CFF', texto: '#fff' },
  engrenagem: { nome: 'Engrenagem', cor: '#E0A458', texto: '#2e1a05' },
};

export const RARIDADES = {
  comum: { nome: 'Comum', ordem: 1 }, raro: { nome: 'Raro', ordem: 2 }, mitico: { nome: 'Mítico', ordem: 3 },
  lendario: { nome: 'Lendário', ordem: 4 }, divino: { nome: 'Divino', ordem: 5 },
};

export const hojeLocal = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
export const somaDias = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400e3).toISOString().slice(0, 10);
export const fmtData = (iso) => (iso ? iso.slice(8, 10) + '/' + iso.slice(5, 7) + '/' + iso.slice(0, 4) : '');
export const fmtDataHora = (iso) => new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' });
export const fmtHora = (iso) => new Date(iso).toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit' });
export const fmtDiaSemana = (iso) => new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', weekday: 'long', day: '2-digit', month: 'long' });
export const luas = (n) => `${n} ${n === 1 ? 'lua' : 'luas'}`;

export const STATUS_RESERVA = {
  pendente: { nome: 'Pendente', classe: 'st-pendente' }, aprovada: { nome: 'Aprovada', classe: 'st-ok' },
  em_estadia: { nome: 'Em estadia', classe: 'st-ativa' }, finalizada: { nome: 'Finalizada', classe: 'st-fim' },
  recusada: { nome: 'Recusada', classe: 'st-ruim' }, cancelada: { nome: 'Cancelada', classe: 'st-ruim' },
};
export const STATUS_DESAFIO = {
  agendado: { nome: 'Agendado', classe: 'st-ok' }, vitoria: { nome: 'Vitória', classe: 'st-ativa' },
  derrota: { nome: 'Derrota', classe: 'st-ruim' }, cancelado: { nome: 'Cancelado', classe: 'st-ruim' },
};
