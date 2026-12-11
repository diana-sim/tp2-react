import { useState } from 'react';
import { ingresar, registrarse, ingresarConGoogle, mandarMailContrasena, mensajeDeError } from '../services/auth.js';
import Icono from './Icono.jsx';
import LogoGoogle from './LogoGoogle.jsx';

// Pantalla de login y signup: es UN solo formulario que cambia de modo.
// v6: rediseño (tarjeta centrada, campos rellenos, ver/ocultar contraseña,
// "¿Olvidaste tu contraseña?") y entrar con Google.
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
    <div className="login">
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
  );
}
