import { useDatosApp } from '../lib/contexto.js';

// Etiqueta de la materia con su color (v5.1).
export default function TagMateria({ materia }) {
  const { colorMateria } = useDatosApp();
  return <span className={'tag mat-' + colorMateria(materia)}>{materia}</span>;
}
