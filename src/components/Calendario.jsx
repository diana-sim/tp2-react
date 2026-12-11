import { useState } from 'react';
import { situacion } from '../lib/calculos.js';
import { claveFecha, fmtFecha } from '../lib/formato.js';
import MarcaCompartida from './MarcaCompartida.jsx';
import { calendarConfigurado } from '../services/googleCalendar.js';
import { feriadosEntre } from '../services/feriados.js';
import LogoGoogle from './LogoGoogle.jsx';

const DIAS = ['lun', 'mar', 'mié', 'jue', 'vie', 'sáb', 'dom'];

// Una entrega dentro del calendario, coloreada según su situación.
function Chip({ t, ritmo, hpd, onAbrir }) {
  const sit = situacion(t, ritmo.factor, hpd);
  return (
    <button className={'chip chip-' + sit.color} onClick={() => onAbrir(t.id)} title={`${t.titulo} · ${sit.etiqueta}`}>
      <MarcaCompartida tarea={t} tamano={12} />{t.titulo}
    </button>
  );
}

// Vista Calendario: un mes, con cada entrega en su fecha.
// Los feriados vienen de una API externa (ver services/feriados.js).
// buscando (v7): si hay una búsqueda, muestra en qué meses están los resultados para saltar ahí.
export default function Calendario({ tareas, ritmo, hpd, feriados = {}, onAbrir, onPasarTodasACalendar, buscando = false }) {
  // Guardamos el primer día del mes que se está mirando.
  const [mes, setMes] = useState(() => { const d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); });

  const cambiarMes = n => setMes(new Date(mes.getFullYear(), mes.getMonth() + n, 1));
  const irAHoy = () => { const d = new Date(); setMes(new Date(d.getFullYear(), d.getMonth(), 1)); };

  // Agrupamos las entregas por fecha: { '2026-11-13': [tarea, tarea] }
  const porFecha = {};
  tareas.forEach(t => {
    if (!t.fechaEntrega) return;
    (porFecha[t.fechaEntrega] ||= []).push(t);
  });
  const sinFecha = tareas.filter(t => !t.fechaEntrega);

  // v7: resultados de la búsqueda por mes → { '2026-10': 2, '2026-11': 1 } (reduce cuenta en un solo recorrido)
  const porMes = buscando
    ? tareas.filter(t => t.fechaEntrega).reduce((acc, t) => { const m = t.fechaEntrega.slice(0, 7); acc[m] = (acc[m] || 0) + 1; return acc; }, {})
    : {};
  const mesesConResultados = Object.keys(porMes).sort();
  const nombreMes = clave => { const t = new Date(clave + '-15T12:00').toLocaleDateString('es-AR', { month: 'long', year: 'numeric' }); return t[0].toUpperCase() + t.slice(1); };

  // Armamos las celdas con semanas completas (v7): arrancamos el lunes anterior al día 1 y terminamos
  // el domingo posterior al último día. Los días que no son de este mes se ven más clarito.
  const huecos = (mes.getDay() + 6) % 7; // getDay: 0 = domingo. Lo pasamos a 0 = lunes.
  const diasDelMes = new Date(mes.getFullYear(), mes.getMonth() + 1, 0).getDate();
  const totalCeldas = Math.ceil((huecos + diasDelMes) / 7) * 7;
  const celdas = Array.from({ length: totalCeldas }, (_, i) => new Date(mes.getFullYear(), mes.getMonth(), i - huecos + 1));
  const esDelMes = d => d.getMonth() === mes.getMonth();

  const hoy = claveFecha(new Date());
  const props = { ritmo, hpd, onAbrir }; // lo que necesita cada Chip
  const delMes = celdas.filter(esDelMes).flatMap(d => porFecha[claveFecha(d)] || []);
  const ultimoDia = new Date(mes.getFullYear(), mes.getMonth() + 1, 0);
  const feriadosDelMes = feriadosEntre(feriados, claveFecha(mes), claveFecha(ultimoDia));

  return (
    <div className="cal">
      <div className="cal-h">
        <h2>{mes.toLocaleDateString('es-AR', { month: 'long', year: 'numeric' })}</h2>
        <div className="cal-nav">
          <button className="btn btn-sm" onClick={() => cambiarMes(-1)} aria-label="Mes anterior">←</button>
          <button className="btn btn-sm" onClick={irAHoy}>Hoy</button>
          <button className="btn btn-sm" onClick={() => cambiarMes(1)} aria-label="Mes siguiente">→</button>
          {calendarConfigurado && onPasarTodasACalendar && (
            <button className="btn btn-sm btn-google" onClick={onPasarTodasACalendar} title="Agrega tus entregas activas a Google Calendar">
              <LogoGoogle /> Pasar a Google Calendar
            </button>
          )}
        </div>
      </div>

      {/* v7: con una búsqueda, saltar a los meses donde hay resultados */}
      {buscando && mesesConResultados.length > 0 && (
        <div className="cal-saltos">
          <span>Resultados en:</span>
          {mesesConResultados.map(m => (
            <button key={m} className={'btn btn-sm' + (m === claveFecha(mes).slice(0, 7) ? ' on' : '')}
                    onClick={() => setMes(new Date(m + '-01T12:00'))}>
              {nombreMes(m)} ({porMes[m]})
            </button>
          ))}
        </div>
      )}

      <div className="cal-grid">
        {DIAS.map(d => <div key={d} className="cal-dia-n">{d}</div>)}
        {celdas.map((d, i) => {
          const clave = claveFecha(d);
          const deEseDia = porFecha[clave] || [];
          const feriado = feriados[clave];
          return (
            <div key={i} className={'cal-celda' + (clave === hoy ? ' hoy' : '') + (clave < hoy ? ' pasado' : '') + (feriado ? ' feriado' : '') + (esDelMes(d) ? '' : ' fuera')}>
              <span className="cal-num">
                {d.getDate()}
                {feriado && <span className="cal-feriado" title={feriado.nombre}>{feriado.nombre}</span>}
              </span>
              <div className="cal-chips">
                {deEseDia.slice(0, 3).map(t => <Chip key={t.id} t={t} {...props} />)}
                {deEseDia.length > 3 && <span className="cal-mas">+{deEseDia.length - 3} más</span>}
              </div>
              {/* en el celular, en lugar de los nombres se ven puntitos */}
              <div className="cal-puntos">
                {deEseDia.map(t => <i key={t.id} className={'pt-' + situacion(t, ritmo.factor, hpd).color}></i>)}
              </div>
            </div>
          );
        })}
      </div>

      {/* Lista del mes: solo se ve en el celular, donde las celdas son chiquitas */}
      {delMes.length > 0 && (
        <div className="cal-lista">
          {delMes.map(t => (
            <div key={t.id} className="cal-lista-f">
              <span className="cal-lista-d">{fmtFecha(t.fechaEntrega)}</span>
              <Chip t={t} {...props} />
            </div>
          ))}
        </div>
      )}

      {/* Debajo del mes: qué feriados tiene, con su nombre completo */}
      {feriadosDelMes.length > 0 && (
        <p className="cal-feriados-mes">
          <span className="punto punto-feriado"></span>
          {feriadosDelMes.length === 1 ? 'Feriado' : 'Feriados'} del mes:{' '}
          {feriadosDelMes.map(f => `${fmtFecha(f.fecha)} · ${f.nombre}`).join('  —  ')}
        </p>
      )}

      {sinFecha.length > 0 && (
        <div className="cal-sinfecha">
          <span className="nota">Sin fecha:</span>
          {sinFecha.map(t => <Chip key={t.id} t={t} {...props} />)}
        </div>
      )}
    </div>
  );
}

