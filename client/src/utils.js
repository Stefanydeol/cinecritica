export const formatDate = (iso) => (iso ? iso.slice(0, 10).split('-').reverse().join('/') : '—');

export const formatDateTime = (sqlDate) =>
  new Date(sqlDate.replace(' ', 'T') + 'Z').toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });

export const runtimeText = (min) => (min ? `${Math.floor(min / 60)}h ${String(min % 60).padStart(2, '0')}min` : '—');

export const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
