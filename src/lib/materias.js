// Lista de materias de la persona (v5). Funciones puras: no tocan Firebase.

// Clave para comparar sin importar mayúsculas, tildes ni espacios de más:
// "Diseño I", "diseno i" y " DISEÑO I " son la misma materia.
export const claveMateria = s =>
  (s || '').trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ');

export const mismaMateria = (a, b) => claveMateria(a) === claveMateria(b);

// Une varias listas, saca vacías y repetidas (se queda con la primera forma escrita) y ordena alfabéticamente.
export const unirMaterias = (...listas) => {
  const vistas = new Map();
  listas.flat().forEach(m => {
    const nombre = (m || '').trim().replace(/\s+/g, ' ');
    if (nombre && !vistas.has(claveMateria(nombre))) vistas.set(claveMateria(nombre), nombre);
  });
  return [...vistas.values()].sort((a, b) => a.localeCompare(b, 'es'));
};
