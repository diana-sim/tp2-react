// Contexto de la app (v5.1).
// Algunos datos los necesitan componentes muy adentro del árbol (la etiqueta de materia
// dentro de una ficha del tablero, el avatar de una parte dentro del detalle...).
// En vez de pasarlos por props de componente en componente, App los "provee" una vez
// y cada componente los "usa" con useDatosApp().
import { createContext, useContext } from 'react';

export const DatosApp = createContext({
  colorMateria: () => 'gris', // nombre de materia → clave de color ('rosa', 'celeste'…)
  fotoDe: () => null,         // uid → foto (data URL) o null
  equipos: [],                // mis equipos: [{ id, nombre, personas: [{ uid, email, nombre }] }]
});

export const useDatosApp = () => useContext(DatosApp);
