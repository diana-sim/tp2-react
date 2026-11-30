// Feriados de Argentina (API externa, v4).
// Usamos ArgentinaDatos: https://argentinadatos.com/docs/
// Es pública y gratuita: no necesita clave ni login. Devuelve, para un año:
//   [{ fecha: '2026-11-23', tipo: 'trasladable', nombre: 'Día de la Soberanía Nacional' }, ...]
const URL_BASE = 'https://api.argentinadatos.com/v1/feriados';

// Guardamos lo que ya trajimos para no pedir el mismo año dos veces.
const yaLeidos = {};

// Trae los feriados de un año y los devuelve como { '2026-11-23': { nombre, tipo } }.
export async function leerFeriados(anio) {
  if (yaLeidos[anio]) return yaLeidos[anio];
  const respuesta = await fetch(`${URL_BASE}/${anio}`);
  if (!respuesta.ok) throw new Error(`La API de feriados respondió ${respuesta.status}`);
  const lista = await respuesta.json();
  const porFecha = {};
  lista.forEach(f => { porFecha[f.fecha] = { nombre: f.nombre, tipo: f.tipo }; });
  yaLeidos[anio] = porFecha;
  return porFecha;
}

// Varios años juntos (por ejemplo, este y el que viene, para cuando estamos en diciembre).
// Si un año falla, seguimos con los demás: los feriados son una ayuda, no algo imprescindible.
export async function leerFeriadosDeVariosAnios(anios) {
  const resultados = await Promise.allSettled(anios.map(leerFeriados));
  const todos = {};
  resultados.forEach(r => { if (r.status === 'fulfilled') Object.assign(todos, r.value); });
  if (resultados.every(r => r.status === 'rejected')) throw new Error('No se pudieron leer los feriados');
  return todos;
}

// Feriados entre dos fechas (incluidas), ordenados: [{ fecha, nombre, tipo }]
export function feriadosEntre(feriados, desde, hasta) {
  return Object.entries(feriados || {})
    .filter(([fecha]) => fecha >= desde && fecha <= hasta)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([fecha, f]) => ({ fecha, ...f }));
}
