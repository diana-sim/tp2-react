import { situacion, diasRestantes, progreso } from '../lib/calculos.js';
import { fmtFecha, textoDias } from '../lib/formato.js';
import BarraProgreso from './BarraProgreso.jsx';
import EtiquetaSituacion from './EtiquetaSituacion.jsx';
import MarcaCompartida from './MarcaCompartida.jsx';

// Tarjeta de una entrega (v6, sección Hoy). El fondo es el color de su urgencia
// (rojo = vencida o en riesgo, ámbar = justo o vence pronto, verde = con tiempo).
export default function TarjetaEntrega({ tarea, ritmo, hpd, onAbrir }) {
  const sit = situacion(tarea, ritmo.factor, hpd);

  return (
    <button className={'tarjeta tarjeta-' + sit.color} onClick={() => onAbrir(tarea.id)}>
      <span className="tarjeta-top">
        <span className="tarjeta-mat">{tarea.materia}</span>
        <EtiquetaSituacion sit={sit} />
      </span>
      <span className="tarjeta-tit"><MarcaCompartida tarea={tarea} />{tarea.titulo}</span>
      <span className="tarjeta-meta">
        {fmtFecha(tarea.fechaEntrega)}{tarea.fechaEntrega && <> · {textoDias(diasRestantes(tarea))}</>}
      </span>
      <span className="tarjeta-pie">
        <span className="tarjeta-prog">
          <BarraProgreso tarea={tarea} color={sit.color} />
          <span className="tarjeta-pct">{progreso(tarea)}%</span>
        </span>
      </span>
    </button>
  );
}
