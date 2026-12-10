import { useDatosApp } from '../lib/contexto.js';
import { iniciales, nombreVisible, colorDe } from '../lib/personas.js';

// Circulito de una persona (v5.1): su foto si tiene, y si no sus iniciales.
// uid → para buscar la foto · ficha → { email, nombre } para las iniciales · clase → tamaño (avatar-sm, avatar-xs, avatar-g)
// conColor → fondo con el color propio de la persona (se usa en las partes asignadas).
export default function Avatar({ uid, ficha, clase = '', conColor = false, titulo }) {
  const { fotoDe } = useDatosApp();
  const foto = uid ? fotoDe(uid) : null;
  const estilo = !foto && conColor ? { background: colorDe(uid) } : undefined;
  return (
    <span className={'avatar ' + clase + (foto ? ' con-foto' : '')} style={estilo} title={titulo} aria-hidden={titulo ? undefined : true}>
      {foto ? <img src={foto} alt={titulo || nombreVisible(ficha)} /> : iniciales(ficha)}
    </span>
  );
}
