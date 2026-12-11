import { useEffect, useState } from 'react';
import { ingresar, registrarse, ingresarConGoogle, mandarMailContrasena, mensajeDeError } from '../services/auth.js';
import Icono from './Icono.jsx';
import LogoGoogle from './LogoGoogle.jsx';
import Mascota from './Mascota.jsx';

// Pantalla de login y signup: es UN solo formulario que cambia de modo.
// v7: a la izquierda, una "vitrina" animada que va mostrando lo que hace la app (mismas animaciones CSS del onboarding).
// v6: rediseño sobre un fondo animado que ocupa toda la pantalla. A la izquierda se cuenta qué
// es Al día (con una muestra de cómo se ven las entregas); a la derecha, el formulario.
// No hace falta avisarle a App cuando sale bien: Firebase detecta la sesión
// nueva (escucharSesion) y App muestra la app sola.
export default function Login() {
  const [modo, setModo] = useState('ingresar'); // 'ingresar' | 'registrarse'
  const [email, setEmail] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [verClave, setVerClave] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [enviando, setEnviando] = useState(false);

  const esRegistro = modo === 'registrarse';
  const limpiar = () => { setError(''); setAviso(''); };

  const enviar = async e => {
    e.preventDefault();
    // Validaciones básicas antes de molestar a Firebase
    if (!email.trim()) return setError('Escribí tu email.');
    if (contrasena.length < 6) return setError('La contraseña tiene que tener al menos 6 caracteres.');

    limpiar();
    setEnviando(true);
    try {
      if (esRegistro) await registrarse(email.trim(), contrasena);
      else await ingresar(email.trim(), contrasena);
      // Si salió bien no hacemos nada más: App se entera sola.
    } catch (err) {
      setError(mensajeDeError(err));
      setEnviando(false);
    }
  };

  const conGoogle = async () => {
    limpiar();
    setEnviando(true);
    try {
      await ingresarConGoogle();
    } catch (err) {
      // Si la persona cerró la ventanita de Google, no es un error para mostrar.
      if (err?.code !== 'auth/popup-closed-by-user' && err?.code !== 'auth/cancelled-popup-request') setError(mensajeDeError(err));
      setEnviando(false);
    }
  };

  const olvide = async () => {
    limpiar();
    if (!email.trim()) return setError('Escribí tu email arriba y te mando un link para elegir otra contraseña.');
    try {
      await mandarMailContrasena(email.trim());
      setAviso(`Listo: si hay una cuenta con ${email.trim()}, te llega un mail para elegir otra contraseña.`);
    } catch (err) {
      setError(mensajeDeError(err));
    }
  };

  const cambiarModo = () => {
    setModo(esRegistro ? 'ingresar' : 'registrarse');
    limpiar();
  };

  return (
    <div className="login login-split">
      {/* Fondo de toda la pantalla: círculos de color desenfocados que se mueven despacio */}
      <div className="login-fondo" aria-hidden="true"><i></i><i></i><i></i><i></i></div>

      {/* Izquierda: qué es Al día. En el celular queda arriba y más corta. */}
      <aside className="login-intro">
        <div className="login-marca"><span className="login-logo-chico"><Icono nombre="check" tamano={18} /></span>Al día</div>
        <h2>Organizá la facu y llegá a todas tus entregas.</h2>
        <p className="login-bajada">Cargás tus entregas, le contás cuánto tiempo tenés por día y te avisa cuáles están en riesgo antes de que sea tarde.</p>

        <Vitrina />
      </aside>

      <div className="login-lado">
      <form className="login-caja" onSubmit={enviar} noValidate>
        <div className="login-logo"><Icono nombre="check" tamano={28} /></div>
        <h1>{esRegistro ? 'Creá tu cuenta' : '¿Estás al día?'}</h1>
        <p className="sub">
          {esRegistro ? 'Así tus entregas te esperan en cualquier compu o celular.' : 'Ingresá para ver tus entregas.'}
        </p>

        {error && <p className="error">{error}</p>}
        {aviso && <p className="exito">{aviso}</p>}

        <label className="lbl-c" htmlFor="l-email">Email</label>
        <input id="l-email" className="campo campo-lleno" type="email" autoComplete="email" autoFocus
               placeholder="tu@email.com"
               value={email} onChange={e => { setEmail(e.target.value); limpiar(); }} />

        <label className="lbl-c" htmlFor="l-clave">Contraseña</label>
        <div className="campo-clave">
          <input id="l-clave" className="campo campo-lleno" type={verClave ? 'text' : 'password'}
                 autoComplete={esRegistro ? 'new-password' : 'current-password'}
                 placeholder={esRegistro ? 'Mínimo 6 caracteres' : ''}
                 value={contrasena} onChange={e => { setContrasena(e.target.value); limpiar(); }} />
          <button type="button" className="ver-clave" onClick={() => setVerClave(!verClave)}
                  aria-label={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'} title={verClave ? 'Ocultar contraseña' : 'Mostrar contraseña'}>
            <Icono nombre={verClave ? 'ojo-no' : 'ojo'} tamano={18} />
          </button>
        </div>
        {!esRegistro && (
          <div className="login-olvide"><button type="button" className="link-btn" onClick={olvide}>¿Olvidaste tu contraseña?</button></div>
        )}

        <button className="btn btn-pri btn-ancho login-btn" type="submit" disabled={enviando}>
          {enviando ? 'Un segundo…' : esRegistro ? 'Crear cuenta' : 'Ingresar'}
        </button>

        <div className="login-o"><span>o</span></div>

        <button type="button" className="btn btn-ancho login-google" onClick={conGoogle} disabled={enviando}>
          <LogoGoogle tamano={18} /> Continuar con Google
        </button>

        <p className="login-cambio">
          {esRegistro ? '¿Ya tenés cuenta?' : '¿No tenés cuenta?'}{' '}
          <button type="button" className="link-btn link-inline" onClick={cambiarModo}>
            {esRegistro ? 'Ingresá' : 'Registrate'}
          </button>
        </p>
      </form>
      </div>
    </div>
  );
}

// ---------- Vitrina (v7): 4 escenas que se van turnando solas ----------
// Cada escena es un mini dibujo animado con CSS. `key={escena}` hace que React la vuelva a montar,
// así la animación arranca de cero cada vez que aparece.
const ESCENAS = [
  { titulo: 'Cargá tus entregas', texto: 'Cada una con su materia y su fecha, pintada según qué tan urgente es.' },
  { titulo: 'Desarmalas en partes', texto: 'Tachá cada parte y mirá cómo avanza la barra.' },
  { titulo: 'Te aviso si no llegás', texto: 'Con tus horas por día y tu ritmo real, calculo si te da el tiempo.' },
  { titulo: 'Hacelas en grupo', texto: 'Compartí una entrega y repártanse las partes con tus compañeros.' },
];
const DURACION = 4500; // ms que se queda cada escena

function Vitrina() {
  const [escena, setEscena] = useState(0);
  const [pausa, setPausa] = useState(false);

  // Cada DURACION ms pasa a la siguiente (y vuelve a la primera con %). Si el mouse está encima, espera.
  // Con "reducir movimiento" activado no se mueve sola: se cambia con los puntitos.
  useEffect(() => {
    const quieta = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (pausa || quieta) return;
    const id = setTimeout(() => setEscena(e => (e + 1) % ESCENAS.length), DURACION);
    return () => clearTimeout(id); // limpiamos el timer si cambia algo antes
  }, [escena, pausa]);

  const actual = ESCENAS[escena];
  return (
    <div className="vitrina" onMouseEnter={() => setPausa(true)} onMouseLeave={() => setPausa(false)}>
      <div className="vit-escenario" key={escena} aria-hidden="true">
        {escena === 0 && <EscenaEntregas />}
        {escena === 1 && <EscenaPartes />}
        {escena === 2 && <EscenaAviso />}
        {escena === 3 && <EscenaGrupo />}
      </div>
      <div className="vit-texto" key={'t' + escena} aria-live="polite">
        <b>{actual.titulo}</b>
        <span>{actual.texto}</span>
      </div>
      <div className="vit-puntos">
        {ESCENAS.map((e, i) => (
          <button key={e.titulo} type="button" className={i === escena ? 'on' : ''} aria-label={e.titulo}
                  onClick={() => setEscena(i)}>
            {i === escena && !pausa && <i style={{ animationDuration: DURACION + 'ms' }}></i>}
          </button>
        ))}
      </div>
    </div>
  );
}

function EscenaEntregas() {
  return (
    <div className="esc esc-entregas">
      {MUESTRA.map(m => (
        <div key={m.titulo} className={'login-entrega tarjeta-' + m.color}>
          <span className="login-entrega-top"><span>{m.materia}</span><span className={'sit sit-' + m.color}>{m.estado}</span></span>
          <b>{m.titulo}</b>
          <span className="barra"><i style={{ '--avance': m.avance + '%' }}></i></span>
        </div>
      ))}
      <Mascota pose="saludando" tamano={84} />
    </div>
  );
}

function EscenaPartes() {
  const partes = ['Armar los componentes', 'Conectar Firebase', 'Escribir el informe'];
  return (
    <div className="esc esc-partes">
      <div className="login-entrega">
        <span className="login-entrega-top"><span>Frontend II</span><span className="vit-cuenta"></span></span>
        <b>TP2: App React</b>
        {partes.map(p => <div key={p} className="vit-parte"><span></span><em>{p}</em></div>)}
        <span className="barra"><i></i></span>
      </div>
      <Mascota pose="festejando" tamano={78} />
    </div>
  );
}

function EscenaAviso() {
  return (
    <div className="esc esc-aviso">
      <div className="login-entrega">
        <span className="login-entrega-top"><span>Diseño Sonoro</span><span className="sit vit-sit"></span></span>
        <b>Mezcla final</b>
        <div className="vit-dias">{Array.from({ length: 7 }, (_, i) => <i key={i}></i>)}</div>
        <span className="vit-calc">Te faltan <b>9 h</b> · tenés <b className="vit-horas"></b> hasta la fecha</span>
      </div>
      <Mascota pose="preocupada" tamano={78} />
    </div>
  );
}

function EscenaGrupo() {
  const gente = [['A', 'rosa'], ['D', 'celeste'], ['M', 'verde']];
  return (
    <div className="esc esc-grupo">
      <div className="login-entrega">
        <span className="login-entrega-top"><span>Historia del Diseño</span><span className="vit-avatares">
          {gente.map(([l, c]) => <i key={l} className={'vit-av av-' + c}>{l}</i>)}
        </span></span>
        <b>Resumen Bauhaus</b>
        {['Introducción', 'Gropius y la escuela', 'Conclusión'].map((p, i) => (
          <div key={p} className="vit-parte vit-asignada"><em>{p}</em><i className={'vit-av av-' + gente[i][1]}>{gente[i][0]}</i></div>
        ))}
      </div>
      <Mascota pose="pensando" tamano={78} />
    </div>
  );
}

// Entregas de ejemplo para la muestra de la izquierda (no son datos reales)
const MUESTRA = [
  { materia: 'Frontend II', titulo: 'TP2: App React', estado: 'En riesgo', color: 'rojo', avance: 30 },
  { materia: 'Diseño Sonoro', titulo: 'Mezcla final', estado: 'Justo', color: 'ambar', avance: 60 },
  { materia: 'Historia del Diseño', titulo: 'Resumen Bauhaus', estado: 'Con tiempo', color: 'oliva', avance: 80 },
];
