// Buscador (v7): funciones puras que reciben arrays y devuelven arrays nuevos.
// Están escritas para usar (y repasar) los métodos de array que se toman en el final:
// map, filter, find, some, every, sort, slice, reduce, forEach e includes.
// Ninguna modifica los datos originales: siempre devuelven algo nuevo.

// Pasa el texto a minúsculas y le saca las tildes: "Diseño Sonoro" → "diseno sonoro".
// Así "diseno" encuentra "Diseño". normalize('NFD') separa la tilde de la letra y el
// replace borra las tildes sueltas (rango Unicode de los acentos).
export const normalizar = texto =>
  String(texto ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Divide la búsqueda en palabras: "tp frontend" → ["tp", "frontend"]
// filter(Boolean) saca los strings vacíos que quedan si hay espacios dobles.
const palabras = consulta => normalizar(consulta).split(' ').filter(Boolean);

// ¿El texto de un resultado tiene TODAS las palabras buscadas?
//   every → true solo si se cumple para cada palabra
//   some  → true si alguno de los campos incluye la palabra
//   includes → ¿este texto contiene esta palabra?
export const coincide = (consulta, campos) =>
  palabras(consulta).every(p => campos.some(c => normalizar(c).includes(p)));

// Puntaje para ordenar: primero lo que EMPIEZA con lo buscado, después lo que lo contiene.
const puntaje = (consulta, texto) => {
  const q = normalizar(consulta), t = normalizar(texto);
  if (t === q) return 3;
  if (t.startsWith(q)) return 2;
  if (t.includes(q)) return 1;
  return 0;
};

// ---------- Entregas ----------
// filter: me quedo con las que coinciden (por título o materia)
// map: armo un objeto con lo que el buscador necesita mostrar
// sort: las mejores primero; a igual puntaje, las que vencen antes
// slice: solo las primeras `limite`
export function buscarEntregas(tareas, consulta, limite = 6) {
  return tareas
    .filter(t => coincide(consulta, [t.titulo, t.materia]))
    .map(t => ({
      tipo: 'entrega',
      id: t.id,
      titulo: t.titulo,
      detalle: t.materia,
      fecha: t.fechaEntrega,
      terminada: t.estado === 'terminada',
      puntos: puntaje(consulta, t.titulo),
    }))
    .sort((a, b) => b.puntos - a.puntos || (a.terminada - b.terminada) || (a.fecha || '9').localeCompare(b.fecha || '9'))
    .slice(0, limite);
}

// ---------- Compañeros ----------
// filter: solo los contactos aceptados
// map: de cada contacto saco la ficha de la OTRA persona (find busca su uid en "miembros")
// filter: los que coinciden por nombre o email
export function buscarCompaneros(contactos, miUid, consulta, limite = 5) {
  return contactos
    .filter(c => c.estado === 'aceptada')
    .map(c => {
      const otro = c.miembros.find(m => m !== miUid);
      const ficha = c.info?.[otro] || {};
      return { tipo: 'companero', id: otro, titulo: ficha.nombre || ficha.email, detalle: ficha.email, ficha };
    })
    .filter(r => coincide(consulta, [r.titulo, r.detalle]))
    .slice(0, limite);
}

// ---------- Materias ----------
// reduce: cuento cuántas entregas tiene cada materia, en un solo recorrido
//   empieza con {} y en cada vuelta suma 1 a la materia de esa entrega
// filter + map: las materias que coinciden, con su cantidad
export function buscarMaterias(materias, tareas, consulta, limite = 5) {
  const cuantas = tareas.reduce((acc, t) => {
    const clave = normalizar(t.materia);
    acc[clave] = (acc[clave] || 0) + 1;
    return acc;
  }, {});

  return materias
    .filter(m => coincide(consulta, [m]))
    .map(m => ({ tipo: 'materia', id: m, titulo: m, cantidad: cuantas[normalizar(m)] || 0 }))
    .sort((a, b) => b.cantidad - a.cantidad)
    .slice(0, limite);
}

// ---------- Todo junto ----------
// Devuelve los tres grupos y una lista "plana" para moverse con las flechas del teclado.
// forEach: recorro los grupos y voy agregando cada resultado a la lista plana.
export function buscarTodo({ tareas, contactos, materias, miUid }, consulta) {
  if (!normalizar(consulta)) return { grupos: [], plana: [], total: 0 };

  const grupos = [
    { clave: 'entregas', titulo: 'Entregas', items: buscarEntregas(tareas, consulta) },
    { clave: 'materias', titulo: 'Materias', items: buscarMaterias(materias, tareas, consulta) },
    { clave: 'companeros', titulo: 'Compañeros', items: buscarCompaneros(contactos, miUid, consulta) },
  ].filter(g => g.items.length > 0);   // filter: solo los grupos que tienen algo

  const plana = [];
  grupos.forEach(g => g.items.forEach(item => plana.push(item)));

  // reduce: total de resultados sumando el largo de cada grupo
  const total = grupos.reduce((suma, g) => suma + g.items.length, 0);

  return { grupos, plana, total };
}

// Parte un texto en [antes, lo que coincide, después] para resaltar lo buscado.
// indexOf: en qué posición aparece; slice: corta el texto en esas posiciones.
export function resaltar(texto, consulta) {
  const t = String(texto ?? '');
  const p = palabras(consulta)[0];
  if (!p) return [t, '', ''];
  const i = normalizar(t).indexOf(p);   // normalizar no cambia el largo para letras con tilde
  if (i < 0) return [t, '', ''];
  return [t.slice(0, i), t.slice(i, i + p.length), t.slice(i + p.length)];
}
