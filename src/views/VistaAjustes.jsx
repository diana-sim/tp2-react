import { useRef, useState } from 'react';
import StepperHoras from '../components/StepperHoras.jsx';
import Icono from '../components/Icono.jsx';
import { iaConfigurada, TIPOS_ACEPTADOS } from '../services/materiasIA.js';
import MiCuenta from '../components/MiCuenta.jsx';
import { borrarCuenta, resetearCuenta } from '../services/cuenta.js';
import { mensajeDeError } from '../services/auth.js';

const TEMAS = [
  { clave: 'claro', texto: 'Claro' },
  { clave: 'oscuro', texto: 'Oscuro' },
  { clave: 'sistema', texto: 'Automático' },
];
const MODOS = [
  { clave: 'real', texto: 'Reales' },
  { clave: 'vacio', texto: 'Vacía' },
  { clave: 'demo', texto: 'Ejemplos' },
];

// Ajustes (v6): una lista compacta. Mi cuenta (con la zona de peligro), Estudio, Apariencia y Ayuda.
// Cada fila: nombre y explicación a la izquierda, el control a la derecha.
// Lo de "Mi cuenta" (foto, nombre, email, contraseña) está en el pop-up que abre tu perfil.
export default function VistaAjustes({
  uid, nombre, email, tieneFoto, onCambiarFoto, onCambiarNombre, tema, onCambiarTema,
  hpd, onCambiarHoras, onMisMaterias, onCargarPlan, onAyuda, onVerBienvenida, carrera, onCambiarCarrera, modo, onCambiarModo, onReseteada, conGoogle,
}) {
  const plan = useRef(null); // selector de archivo para "Cargar plan de estudios"

  return (
    <>
      <div className="head"><div><h1>Ajustes</h1><p className="sub">Cómo querés usar la app.</p></div></div>
      <div className="ajustes">
        <section className="card">
          <div className="card-h"><h2>Mi cuenta</h2></div>
          <MiCuenta {...{ uid, nombre, email, tieneFoto, onCambiarFoto, onCambiarNombre, conGoogle }} />

          {/* Zona de peligro, como la de GitHub: lo que no se puede deshacer, aparte y en rojo */}
          <div className="peligro">
            <h3>Zona de peligro</h3>
            <AccionPeligrosa conGoogle={conGoogle}
              titulo="Resetear cuenta" texto="Empezás de cero, pero tu cuenta sigue."
              boton="Resetear" botonFinal="Resetear mi cuenta" haciendo="Reseteando…"
              detalle={<>
                <li>Las entregas que <b>creaste</b> se eliminan para todos; de las <b>compartidas</b>, salís.</li>
                <li>Se borran tus materias y tus equipos.</li>
                <li>Quedan tu nombre, tu foto, tus compañeros y el tema.</li>
              </>}
              accion={async clave => { await resetearCuenta(clave); onReseteada(); }} />
            <AccionPeligrosa conGoogle={conGoogle}
              titulo="Borrar cuenta" texto="Se borran tu cuenta y todos tus datos."
              boton="Borrar cuenta" botonFinal="Borrar mi cuenta para siempre" haciendo="Borrando…"
              detalle={<>
                <li>Las entregas que <b>creaste</b> se eliminan para todos, también las compartidas.</li>
                <li>De las entregas que te <b>compartieron</b>, salís (siguen para los demás).</li>
                <li>Se borran tus compañeros, solicitudes, materias, preferencias y tu foto.</li>
              </>}
              accion={borrarCuenta} />
          </div>
        </section>


        <section className="card">
          <div className="card-h"><h2>Estudio</h2></div>
          <div className="aj-fila">
            <div><b>Carrera</b><p className="aviso">La que contaste en la bienvenida.</p></div>
            <CampoCarrera valor={carrera} onGuardar={onCambiarCarrera} />
          </div>
          <div className="aj-fila">
            <div><b>Horas por día</b><p className="aviso">Con esto calculo si llegás a cada entrega.</p></div>
            <StepperHoras valor={hpd} onCambiar={onCambiarHoras} />
          </div>
          <div className="aj-fila aj-fila-ancha">
            <div>
              <b>Mis materias</b>
              <p className="aviso">Tu lista y sus colores. Subí tu plan de estudios (PDF o captura) y la IA arma la lista por vos.</p>
            </div>
            <div className="aj-botones">
              <button className="btn btn-sm" onClick={onMisMaterias}>Editar materias</button>
              {iaConfigurada && (
                <>
                  <input ref={plan} type="file" accept={TIPOS_ACEPTADOS.join(',')} hidden
                         onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) onCargarPlan(f); }} />
                  <button className="btn btn-sm btn-pri" onClick={() => plan.current.click()}>
                    <Icono nombre="chispa" /> Cargar plan de estudios
                  </button>
                </>
              )}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-h"><h2>Apariencia</h2></div>
          <div className="aj-fila">
            <div><b>Tema</b><p className="aviso">"Automático" sigue a tu compu o celular.</p></div>
            <div className="segmento" role="radiogroup" aria-label="Tema">
              {TEMAS.map(t => (
                <button key={t.clave} role="radio" aria-checked={tema === t.clave} className={tema === t.clave ? 'on' : ''}
                        onClick={() => onCambiarTema(t.clave)}>{t.texto}</button>
              ))}
            </div>
          </div>
        </section>

        <section className="card">
          <div className="card-h"><h2>Ayuda</h2></div>
          <div className="aj-fila">
            <div><b>¿Tenés dudas?</b><p className="aviso">Preguntas frecuentes sobre entregas, compartir, integraciones y tu cuenta.</p></div>
            <button className="btn btn-sm" onClick={onAyuda}>Ir a Ayuda</button>
          </div>
          <div className="aj-fila">
            <div><b>Bienvenida</b><p className="aviso">Volvé a ver el paso a paso del principio.</p></div>
            <button className="btn btn-sm" onClick={onVerBienvenida}>Ver de nuevo</button>
          </div>
        </section>

        {modo && (
          <section className="card card-dev">
            <div className="card-h"><h2>Desarrollo</h2><span className="nota">solo en npm run dev</span></div>
            <div className="aj-fila">
              <div><b>Datos de prueba</b><p className="aviso">Ficticios: no se guardan.</p></div>
              <div className="segmento">
                {MODOS.map(m => <button key={m.clave} className={modo === m.clave ? 'on' : ''} onClick={() => onCambiarModo(m.clave)}>{m.texto}</button>)}
              </div>
            </div>
          </section>
        )}

      </div>
    </>
  );
}

// ---------- Una acción de la zona de peligro (resetear o borrar) ----------
// Pide la contraseña y que marques "Entiendo" antes de hacer algo que no se puede deshacer.
// Con cuenta de Google no hay contraseña: al confirmar se abre la ventanita de Google.
function AccionPeligrosa({ titulo, texto, boton, botonFinal, haciendo, detalle, accion, conGoogle }) {
  const [abierto, setAbierto] = useState(false);
  const [clave, setClave] = useState('');
  const [entiendo, setEntiendo] = useState(false);
  const [error, setError] = useState('');
  const [ocupado, setOcupado] = useState(false);
  const [listo, setListo] = useState(false);

  const cerrar = () => { setAbierto(false); setClave(''); setEntiendo(false); setError(''); };

  const confirmar = async e => {
    e.preventDefault();
    setError('');
    setOcupado(true);
    try {
      await accion(clave); // si es borrar la cuenta, Firebase cierra la sesión y aparece el login
      cerrar();
      setListo(true);
    } catch (err) {
      setError(err?.code ? mensajeDeError(err) : 'No se pudo hacer. Probá de nuevo.');
    } finally {
      setOcupado(false);
    }
  };

  return (
    <div className="peligro-item">
      <div className="aj-fila">
        <div><b>{titulo}</b><p className="aviso">{listo ? 'Listo: tu cuenta quedó como nueva.' : texto}</p></div>
        <button className="btn btn-sm btn-peligro" onClick={() => (abierto ? cerrar() : (setAbierto(true), setListo(false)))}>{abierto ? 'Cancelar' : boton}</button>
      </div>
      {abierto && (
        <form className="aj-form aj-form-col" onSubmit={confirmar}>
          <ul className="aj-lista">{detalle}</ul>
          {error && <p className="error">{error}</p>}
          {conGoogle
            ? <p className="aviso">Para confirmar te vamos a pedir que elijas tu cuenta de Google.</p>
            : <input className="campo" type="password" placeholder="Tu contraseña" aria-label={'Contraseña para ' + titulo.toLowerCase()} autoComplete="current-password" value={clave} onChange={e => setClave(e.target.value)} />}
          <label className="aj-check"><input type="checkbox" checked={entiendo} onChange={e => setEntiendo(e.target.checked)} /> Entiendo que no se puede deshacer.</label>
          <button className="btn btn-sm btn-peligro-lleno" disabled={!entiendo || (!conGoogle && !clave) || ocupado}>{ocupado ? haciendo : botonFinal}</button>
        </form>
      )}
    </div>
  );
}

// Carrera: se guarda al salir del campo (o con Enter), sólo si cambió
function CampoCarrera({ valor, onGuardar }) {
  const [texto, setTexto] = useState(valor);
  const guardar = () => { if (texto.trim() !== valor) onGuardar(texto.trim()); };
  return (
    <input className="campo aj-carrera" placeholder="Ej: Diseño Multimedial" value={texto}
           onChange={e => setTexto(e.target.value)} onBlur={guardar}
           onKeyDown={e => { if (e.key === 'Enter') e.currentTarget.blur(); }} />
  );
}
