import { useRef, useState } from 'react';
import Modal from './Modal.jsx';
import Mascota from './Mascota.jsx';
import { unirMaterias, mismaMateria } from '../lib/materias.js';
import { PALETA } from '../lib/colores.js';
import { useDatosApp } from '../lib/contexto.js';
import { extraerMaterias, iaConfigurada, ErrorMaterias, TIPOS_ACEPTADOS } from '../services/materiasIA.js';

// "Mis materias" (v5): la lista que usa el formulario de nueva entrega.
// Se cargan a mano o se importan con IA desde el plan de estudios (PDF o captura).
// Cada cambio se guarda enseguida en las preferencias (onGuardar devuelve true si salió bien).
// onColor(materia, clave) guarda el color elegido para una materia (v5.1).
export default function MisMaterias({ materias, onGuardar, onColor, onCerrar }) {
  const { colorMateria } = useDatosApp();
  const [pintando, setPintando] = useState(null); // materia a la que le estás eligiendo color
  const [nueva, setNueva] = useState('');
  const [error, setError] = useState('');
  const [fase, setFase] = useState('lista');         // 'lista' | 'leyendo' | 'elegir'
  const [encontradas, setEncontradas] = useState([]); // lo que devolvió la IA
  const [elegidas, setElegidas] = useState(new Set());
  const [confirmarBorrado, setConfirmarBorrado] = useState(false); // paso de confirmación de "Borrar todas"
  const archivo = useRef(null);

  const guardar = async lista => {
    setError('');
    if (!(await onGuardar(lista))) setError('No se pudo guardar. Probá de nuevo.');
  };

  const agregar = e => {
    e.preventDefault();
    if (!nueva.trim()) return;
    if (materias.some(m => mismaMateria(m, nueva))) return setError('Esa materia ya está en tu lista.');
    guardar(unirMaterias(materias, [nueva]));
    setNueva('');
  };

  // ---------- importar con IA ----------
  const leer = async e => {
    const elegido = e.target.files?.[0];
    e.target.value = ''; // permite volver a elegir el mismo archivo
    if (!elegido) return;
    setError('');
    setFase('leyendo');
    try {
      const lista = await extraerMaterias(elegido);
      if (!lista.length) { setFase('lista'); return setError('No encontré materias en ese archivo. Probá con otra captura o con el PDF del plan.'); }
      setEncontradas(lista);
      // Por defecto quedan tildadas las que todavía no tenés.
      setElegidas(new Set(lista.filter(m => !materias.some(x => mismaMateria(x, m.nombre))).map(m => m.nombre)));
      setFase('elegir');
    } catch (err) {
      setFase('lista');
      setError(err instanceof ErrorMaterias ? err.message : 'Algo salió mal al leer el archivo.');
    }
  };

  const alternar = nombre => {
    const copia = new Set(elegidas);
    if (copia.has(nombre)) copia.delete(nombre);
    else copia.add(nombre);
    setElegidas(copia);
  };

  const confirmar = async () => {
    await guardar(unirMaterias(materias, [...elegidas]));
    setFase('lista');
  };

  // Agrupamos por año si la IA lo encontró ("1.er año", "2.º año"…).
  const grupos = encontradas.reduce((acc, m) => {
    const g = m.anio ? `${m.anio}.º año` : 'Sin año';
    (acc[g] ||= []).push(m);
    return acc;
  }, {});

  return (
    <Modal titulo="Mis materias" onCerrar={fase === 'leyendo' ? null : onCerrar}>
      {error && <p className="error">{error}</p>}

      {fase === 'leyendo' && (
        <div className="con-mascota ia-leyendo">
          <Mascota pose="pensando" tamano={64} />
          <p><b>Leyendo tu plan de estudios…</b><br /><span className="aviso">Puede tardar unos segundos.</span></p>
        </div>
      )}

      {fase === 'elegir' && (
        <>
          <p className="ia-res">Encontré <b>{encontradas.length}</b> materias. Tildá las que estás cursando o vas a cursar.</p>
          <div className="ia-acciones">
            <button type="button" className="link-btn" onClick={() => setElegidas(new Set(encontradas.map(m => m.nombre)))}>Todas</button>
            <button type="button" className="link-btn" onClick={() => setElegidas(new Set())}>Ninguna</button>
          </div>
          <div className="ia-lista">
            {Object.entries(grupos).sort(([a], [b]) => (parseInt(a) || 99) - (parseInt(b) || 99)).map(([grupo, lista]) => (
              <div key={grupo}>
                {Object.keys(grupos).length > 1 && <h4 className="ia-grupo">{grupo}</h4>}
                {lista.map(m => {
                  const ya = materias.some(x => mismaMateria(x, m.nombre));
                  return (
                    <label key={m.nombre} className={'ia-item' + (ya ? ' ya' : '')}>
                      <input type="checkbox" checked={ya || elegidas.has(m.nombre)} disabled={ya} onChange={() => alternar(m.nombre)} />
                      <span>{m.nombre}{m.cuatrimestre && <span className="nota"> · {m.cuatrimestre}</span>}</span>
                      {ya && <span className="nota">ya está</span>}
                    </label>
                  );
                })}
              </div>
            ))}
          </div>
          <p className="aviso">Revisá la lista: la IA puede equivocarse con algún nombre. Después lo podés corregir.</p>
          <div className="fila-f">
            <button type="button" className="btn" onClick={() => setFase('lista')}>Cancelar</button>
            <button type="button" className="btn btn-pri" disabled={!elegidas.size} onClick={confirmar}>
              Agregar {elegidas.size} {elegidas.size === 1 ? 'materia' : 'materias'}
            </button>
          </div>
        </>
      )}

      {fase === 'lista' && (
        <>
          <p className="aviso aviso-arriba">Estas materias aparecen al crear una entrega, así no las tenés que escribir cada vez. Tocá el circulito para cambiarle el color.</p>
          {materias.length === 0
            ? <p className="aviso">Todavía no cargaste materias.</p>
            : (
              <div className="mat-chips">
                {materias.map(m => (
                  <span className={'invitar-chip mat-chip mat-' + colorMateria(m)} key={m}>
                    <button type="button" className={'mat-punto' + (pintando === m ? ' on' : '')} aria-label={`Color de ${m}`} title="Cambiar color"
                            onClick={() => setPintando(pintando === m ? null : m)}></button>
                    {m}
                    <button type="button" className="x" aria-label={`Sacar ${m}`} onClick={() => guardar(materias.filter(x => x !== m))}>×</button>
                  </span>
                ))}
              </div>
            )}

          {/* Paleta para la materia elegida */}
          {pintando && materias.includes(pintando) && (
            <div className="mat-paleta">
              <span className="nota">Color de <b>{pintando}</b>:</span>
              {PALETA.map(c => (
                <button type="button" key={c.clave} className={'mat-color mat-' + c.clave + (colorMateria(pintando) === c.clave ? ' on' : '')}
                        aria-label={c.nombre} title={c.nombre}
                        onClick={async () => { await onColor(pintando, c.clave); setPintando(null); }}></button>
              ))}
            </div>
          )}

          {/* Borrar todas: pide confirmación en dos pasos, sin ventana emergente */}
          {materias.length > 0 && (
            confirmarBorrado ? (
              <div className="mat-borrar">
                <span>¿Borrar las {materias.length} materias? Tus entregas no se tocan.</span>
                <button type="button" className="btn btn-sm" onClick={() => setConfirmarBorrado(false)}>Cancelar</button>
                <button type="button" className="btn btn-sm btn-peligro"
                        onClick={async () => { await guardar([]); setConfirmarBorrado(false); }}>Sí, borrar todas</button>
              </div>
            ) : (
              <button type="button" className="link-btn mat-borrar-link" onClick={() => setConfirmarBorrado(true)}>Borrar todas</button>
            )
          )}

          <form className="fila-horas mat-agregar" onSubmit={agregar}>
            <input className="campo crece" placeholder="Agregar una materia" aria-label="Nueva materia"
                   value={nueva} onChange={e => { setNueva(e.target.value); setError(''); }} />
            <button type="submit" className="btn btn-sm">Agregar</button>
          </form>

          <div className="ia-caja">
            <div>
              <b>Importar con IA</b>
              <p className="aviso">Subí el plan de estudios de tu carrera (PDF) o una captura, y armo la lista por vos.</p>
            </div>
            <input ref={archivo} type="file" hidden accept={TIPOS_ACEPTADOS.join(',')} onChange={leer} />
            <button type="button" className="btn btn-pri" disabled={!iaConfigurada} onClick={() => archivo.current.click()}>
              Subir PDF o captura
            </button>
            {!iaConfigurada && <p className="aviso">La importación con IA todavía no está configurada en esta versión de la app.</p>}
          </div>
        </>
      )}
    </Modal>
  );
}
