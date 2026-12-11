import { useRef, useState } from 'react';
import Mascota from './Mascota.jsx';
import Icono from './Icono.jsx';
import StepperHoras from './StepperHoras.jsx';
import { unirMaterias, mismaMateria } from '../lib/materias.js';
import { extraerMaterias, iaConfigurada, ErrorMaterias, TIPOS_ACEPTADOS } from '../services/materiasIA.js';

// Onboarding (v7): la primera vez que entrás, te guía en pasos para dejar la app lista:
// nombre, carrera, materias, horas por día y cómo preferís ver tus entregas.
// Las "animaciones" son CSS puro (@keyframes): no hace falta ninguna librería.
// onTerminar(datos) guarda todo junto; onSaltar deja la app con valores por defecto.
const PASOS = ['hola', 'nombre', 'carrera', 'materias', 'tiempo', 'vista', 'uso'];

const VISTAS = [
  { clave: 'lista', titulo: 'Lista', texto: 'Todo junto, ordenado por urgencia' },
  { clave: 'tablero', titulo: 'Tablero', texto: 'Columnas según el estado de cada entrega' },
  { clave: 'calendario', titulo: 'Calendario', texto: 'Cada entrega en su fecha, mes a mes' },
];

export default function Onboarding({ inicial = {}, onTerminar, onSaltar }) {
  const [paso, setPaso] = useState(0);
  const [nombre, setNombre] = useState(inicial.nombre || '');
  const [carrera, setCarrera] = useState(inicial.carrera || '');
  const [universidad, setUniversidad] = useState(inicial.universidad || '');
  const [materias, setMaterias] = useState(inicial.materias || []);
  const [nueva, setNueva] = useState('');
  const [hpd, setHpd] = useState(inicial.horasPorDia || 3);
  const [vista, setVista] = useState(inicial.vista || 'lista');
  const [leyendo, setLeyendo] = useState(false);
  const [aviso, setAviso] = useState('');
  const [guardando, setGuardando] = useState(false);
  const archivo = useRef(null);

  const clave = PASOS[paso];
  const ultimo = paso === PASOS.length - 1;
  const puedeSeguir = clave !== 'nombre' || nombre.trim().length > 0;

  const siguiente = async () => {
    if (!puedeSeguir) return;
    if (!ultimo) { setPaso(paso + 1); setAviso(''); return; }
    setGuardando(true);
    const ok = await onTerminar({ nombre: nombre.trim(), carrera: carrera.trim(), universidad: universidad.trim(), materias, horasPorDia: hpd, vista });
    if (!ok) setGuardando(false);
  };
  const atras = () => { setPaso(Math.max(0, paso - 1)); setAviso(''); };

  const agregar = e => {
    e.preventDefault();
    const m = nueva.trim();
    if (!m) return;
    if (materias.some(x => mismaMateria(x, m))) { setAviso('Esa materia ya está.'); return; }
    setMaterias(unirMaterias(materias, [m]));
    setNueva(''); setAviso('');
  };

  // Importar con IA: lee el plan de estudios y suma todas las materias (después se pueden sacar)
  const leerPlan = async e => {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    setLeyendo(true); setAviso('');
    try {
      const encontradas = await extraerMaterias(f);
      setMaterias(prev => unirMaterias(prev, encontradas.map(m => m.nombre)));
      setAviso(encontradas.length ? `Encontré ${encontradas.length} materias. Sacá las que no estés cursando.` : 'No encontré materias en ese archivo.');
    } catch (err) {
      setAviso(err instanceof ErrorMaterias ? err.message : 'No pude leer el archivo.');
    } finally {
      setLeyendo(false);
    }
  };

  return (
    <div className="onb" role="dialog" aria-modal="true" aria-label="Bienvenida a Al día">
      <div className="onb-caja">
        {/* Progreso: una rayita por paso */}
        <div className="onb-top">
          <div className="onb-prog" aria-label={`Paso ${paso + 1} de ${PASOS.length}`}>
            {PASOS.map((p, i) => <i key={p} className={i <= paso ? 'on' : ''}></i>)}
          </div>
          {!ultimo && <button className="link-btn" onClick={onSaltar}>Saltar</button>}
        </div>

        <div className="onb-cuerpo" key={clave}>
          {clave === 'hola' && (
            <div className="onb-paso onb-hola">
              <Mascota pose="saludando" tamano={110} />
              <h2>Te doy la bienvenida a Al día</h2>
              <p className="onb-lead">Soy Posti. Te ayudo a organizar la facu: cargás tus entregas, las desarmás en partes y te aviso cuáles están en riesgo antes de que sea tarde.</p>
              <DemoTablero />
              <p className="aviso">En un minuto la dejamos lista para vos.</p>
            </div>
          )}

          {clave === 'nombre' && (
            <form className="onb-paso" onSubmit={e => { e.preventDefault(); siguiente(); }}>
              <span className="onb-num">Paso 1</span>
              <h2>¿Cómo te llamás?</h2>
              <p className="onb-lead">Así te saludo y así te ven tus compañeros cuando comparten una entrega.</p>
              <input className="campo onb-input" autoFocus placeholder="Tu nombre" value={nombre} onChange={e => setNombre(e.target.value)} />
            </form>
          )}

          {clave === 'carrera' && (
            <form className="onb-paso" onSubmit={e => { e.preventDefault(); siguiente(); }}>
              <span className="onb-num">Paso 2</span>
              <h2>¿Qué estudiás?</h2>
              <p className="onb-lead">Es opcional, pero me ayuda a entender tus materias.</p>
              <input className="campo onb-input" autoFocus placeholder="Carrera (ej: Diseño Multimedial)" value={carrera} onChange={e => setCarrera(e.target.value)} />
              <input className="campo onb-input" placeholder="Universidad (ej: UADE)" value={universidad} onChange={e => setUniversidad(e.target.value)} />
            </form>
          )}

          {clave === 'materias' && (
            <div className="onb-paso">
              <span className="onb-num">Paso 3</span>
              <h2>¿Qué materias cursás?</h2>
              <p className="onb-lead">Aparecen al crear una entrega, así no las escribís cada vez. No hace falta cargarlas todas ahora: las podés ir sumando a medida que usás la app.</p>
              {iaConfigurada && (
                <>
                  <input ref={archivo} type="file" hidden accept={TIPOS_ACEPTADOS.join(',')} onChange={leerPlan} />
                  <button type="button" className="onb-ia" onClick={() => archivo.current.click()} disabled={leyendo}>
                    <Icono nombre="chispa" tamano={20} />
                    <span><b>{leyendo ? 'Leyendo tu plan de estudios…' : 'Subí tu plan de estudios'}</b><span>PDF o captura: la IA arma la lista por vos</span></span>
                  </button>
                  <div className="onb-o"><span>o cargalas a mano</span></div>
                </>
              )}
              <form className="onb-agregar" onSubmit={agregar}>
                <input className="campo" placeholder="Nombre de la materia" value={nueva} onChange={e => { setNueva(e.target.value); setAviso(''); }} />
                <button className="btn">Agregar</button>
              </form>
              {aviso && <p className="aviso">{aviso}</p>}
              <div className="onb-chips">
                {materias.map(m => (
                  <span key={m} className="invitar-chip mat-chip">{m}
                    <button type="button" className="x" aria-label={`Sacar ${m}`} onClick={() => setMaterias(materias.filter(x => x !== m))}>×</button>
                  </span>
                ))}
              </div>
            </div>
          )}

          {clave === 'tiempo' && (
            <div className="onb-paso">
              <span className="onb-num">Paso 4</span>
              <h2>¿Cuántas horas por día le podés dedicar a la facu?</h2>
              <p className="onb-lead">Con esto calculo si llegás a cada entrega. Lo podés cambiar cuando quieras.</p>
              <div className="onb-centro"><StepperHoras valor={hpd} onCambiar={setHpd} /></div>
              <DemoSemaforo hpd={hpd} />
            </div>
          )}

          {clave === 'vista' && (
            <div className="onb-paso">
              <span className="onb-num">Paso 5</span>
              <h2>¿Cómo preferís ver tus entregas?</h2>
              <p className="onb-lead">Las tres muestran lo mismo: podés cambiar de vista cuando quieras.</p>
              <div className="onb-vistas">
                {VISTAS.map(v => (
                  <button key={v.clave} type="button" className={'onb-vista' + (vista === v.clave ? ' on' : '')} onClick={() => setVista(v.clave)}>
                    <MiniVista tipo={v.clave} />
                    <b>{v.titulo}</b>
                    <span>{v.texto}</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {clave === 'uso' && (
            <div className="onb-paso">
              <h2>{nombre.trim() ? `¡Listo, ${nombre.trim().split(' ')[0]}!` : '¡Listo!'} Así se usa</h2>
              <div className="onb-tutorial">
                <div className="onb-tip"><DemoCrear /><b>1. Cargá una entrega</b><span>Con su materia y su fecha.</span></div>
                <div className="onb-tip"><DemoPartes /><b>2. Desarmala en partes</b><span>Y tachá cada una cuando la termines.</span></div>
                <div className="onb-tip"><DemoAviso /><b>3. Te aviso si no llegás</b><span>Según tu tiempo y tu ritmo.</span></div>
              </div>
            </div>
          )}
        </div>

        <div className="onb-pie">
          {paso > 0 ? <button className="btn" onClick={atras}>Atrás</button> : <span></span>}
          <button className="btn btn-pri" onClick={siguiente} disabled={!puedeSeguir || guardando || leyendo}>
            {guardando ? 'Guardando…' : ultimo ? 'Empezar' : paso === 0 ? 'Arrancar' : 'Siguiente'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ---------- Mini animaciones (todo CSS: ver "v7 · Onboarding" en index.css) ----------

// Una entrega que pasa de "Pendiente" a "En curso" a "Terminada", en loop
function DemoTablero() {
  return (
    <div className="demo-tablero" aria-hidden="true">
      {['Pendiente', 'En curso', 'Terminada'].map(c => <div key={c} className="demo-col"><span>{c}</span></div>)}
      <div className="demo-ficha"><i></i><b>TP2 React</b><em></em></div>
    </div>
  );
}

// Una entrega de 12 h: con más horas por día, se pone en verde
function DemoSemaforo({ hpd }) {
  const dias = Math.ceil(12 / hpd);
  const estado = dias <= 3 ? ['oliva', 'Con tiempo'] : dias <= 5 ? ['ambar', 'Justo'] : ['rojo', 'En riesgo'];
  return (
    <div className="demo-semaforo" aria-live="polite">
      <span>Una entrega de <b>12 h</b> que vence en 4 días te lleva <b>{dias} {dias === 1 ? 'día' : 'días'}</b> de estudio</span>
      <span className={'sit sit-' + estado[0]}>{estado[1]}</span>
    </div>
  );
}

function MiniVista({ tipo }) {
  if (tipo === 'lista') return <div className="mini mini-lista" aria-hidden="true"><i></i><i></i><i></i></div>;
  if (tipo === 'tablero') return <div className="mini mini-tablero" aria-hidden="true"><span></span><span></span><span></span><i></i></div>;
  return <div className="mini mini-cal" aria-hidden="true">{Array.from({ length: 14 }, (_, i) => <span key={i} className={[3, 8, 11].includes(i) ? 'con' : ''}></span>)}</div>;
}

function DemoCrear() {
  return <div className="demo demo-crear" aria-hidden="true"><span className="demo-mas">+</span><div className="demo-nueva"><b></b><i></i></div></div>;
}
function DemoPartes() {
  return <div className="demo demo-partes" aria-hidden="true">{[0, 1, 2].map(i => <div key={i} className={'demo-parte p' + i}><span></span><i></i></div>)}</div>;
}
function DemoAviso() {
  return <div className="demo demo-aviso" aria-hidden="true"><div className="demo-fila"><i></i><span className="demo-sit"></span></div><div className="demo-barra"><i></i></div></div>;
}
