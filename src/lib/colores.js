// Colores por materia (v5.1). Cada clave tiene su versión clara y oscura en index.css
// (clases .mat-<clave> y variables --<clave>, --<clave>-bg, --<clave>-t).
import { claveMateria } from './materias.js';

export const PALETA = [
  { clave: 'rosa', nombre: 'Rosa' },
  { clave: 'durazno', nombre: 'Durazno' },
  { clave: 'amarillo', nombre: 'Amarillo' },
  { clave: 'verde', nombre: 'Verde' },
  { clave: 'celeste', nombre: 'Celeste' },
  { clave: 'azul', nombre: 'Azul' },
  { clave: 'lila', nombre: 'Lila' },
  { clave: 'gris', nombre: 'Gris' },
];

// Color por defecto: sale del nombre, así cada materia ya tiene uno aunque no lo elijas
// (y siempre el mismo). El gris queda afuera: es para quien lo elija.
export const colorPorDefecto = nombre => {
  let suma = 0;
  for (const letra of claveMateria(nombre)) suma = (suma * 31 + letra.charCodeAt(0)) % 9973;
  return PALETA[suma % (PALETA.length - 1)].clave;
};

// coloresElegidos = preferencias.coloresMaterias → { 'desarrollo frontend ii': 'celeste', … }
export const colorDeMateria = (nombre, coloresElegidos = {}) =>
  coloresElegidos[claveMateria(nombre)] || colorPorDefecto(nombre);
