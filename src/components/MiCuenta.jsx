import { useRef, useState } from 'react';
import Avatar from './Avatar.jsx';
import { prepararFoto, ErrorFoto } from '../lib/imagen.js';
import { cambiarContrasena, cambiarEmail, mandarMailContrasena } from '../services/cuenta.js';
import { mensajeDeError } from '../services/auth.js';

// Mi cuenta (v6): las filas de tu perfil dentro de Ajustes (foto, nombre, email y contraseña).
// Cada fila se abre en el lugar para editarla; no hay pop-up.
// conGoogle (v6): si entrás con Google, el email y la contraseña los maneja Google; acá solo se muestran.
export default function MiCuenta({ uid, nombre, email, tieneFoto, onCambiarFoto, onCambiarNombre, conGoogle }) {
  const archivo = useRef(null);
  const [abierto, setAbierto] = useState(null);   // 'nombre' | 'email' | 'clave' | null
  const [msj, setMsj] = useState({ texto: '', ok: false });
  const [ocupado, setOcupado] = useState(false);
  const [f, setF] = useState({ nombre: nombre || '', email: '', actual: '', nueva: '', repetir: '' });

  const abrir = cual => { setAbierto(abierto === cual ? null : cual); setMsj({ texto: '', ok: false }); setF({ nombre: nombre || '', email: '', actual: '', nueva: '', repetir: '' }); };
  const cambiar = (k, v) => { setF({ ...f, [k]: v }); setMsj({ texto: '', ok: false }); };

  // Corre una acción mostrando "ocupado" y el resultado (ok o error traducido)
  const hacer = async (accion, textoOk) => {
    setOcupado(true);
    try { await accion(); setMsj({ texto: textoOk, ok: true }); setAbierto(null); }
    catch (e) { setMsj({ texto: e?.code ? mensajeDeError(e) : (e?.message || 'Algo salió mal.'), ok: false }); }
    finally { setOcupado(false); }
  };

  const elegirFoto = async e => {
    const elegido = e.target.files?.[0];
    e.target.value = '';
    if (!elegido) return;
    try { const foto = await prepararFoto(elegido); await onCambiarFoto(foto); }
    catch (err) { setMsj({ texto: err instanceof ErrorFoto ? err.message : 'No se pudo usar esa imagen.', ok: false }); }
  };

  return (
    <>
      {msj.texto && <p className={msj.ok ? 'exito' : 'error'}>{msj.texto}</p>}

      {/* Foto */}
      <div className="aj-fila">
        <div className="aj-quien">
          <Avatar uid={uid} ficha={{ nombre, email }} clase="avatar-l" />
          <div><b>Foto de perfil</b><p className="aviso">La ven tus compañeros y la gente de tus entregas.</p></div>
        </div>
        <div className="aj-botones">
          <input ref={archivo} type="file" accept="image/*" hidden onChange={elegirFoto} />
          {tieneFoto && <button className="link-btn" onClick={() => onCambiarFoto(null)}>Quitar</button>}
          <button className="btn btn-sm" onClick={() => archivo.current.click()}>{tieneFoto ? 'Cambiar foto' : 'Agregar foto'}</button>
        </div>
      </div>

      {/* Nombre */}
      <div className="aj-fila">
        <div><b>Nombre</b><p className="aviso">{nombre || 'Sin nombre todavía'}</p></div>
        <button className="btn btn-sm" onClick={() => abrir('nombre')}>{abierto === 'nombre' ? 'Cancelar' : 'Cambiar'}</button>
      </div>
      {abierto === 'nombre' && (
        <form className="aj-form" onSubmit={e => { e.preventDefault(); if (f.nombre.trim()) hacer(async () => { if (!(await onCambiarNombre(f.nombre.trim()))) throw new Error('No se pudo guardar el nombre.'); }, 'Nombre actualizado.'); }}>
          <input className="campo" autoFocus aria-label="Tu nombre" value={f.nombre} onChange={e => cambiar('nombre', e.target.value)} />
          <button className="btn btn-sm btn-pri" disabled={ocupado}>Guardar</button>
        </form>
      )}

      {/* Email */}
      <div className="aj-fila">
        <div><b>Email</b><p className="aviso aj-mail">{email}{conGoogle && ' · cuenta de Google'}</p></div>
        {!conGoogle && <button className="btn btn-sm" onClick={() => abrir('email')}>{abierto === 'email' ? 'Cancelar' : 'Cambiar'}</button>}
      </div>
      {abierto === 'email' && (
        <form className="aj-form aj-form-col" onSubmit={e => {
          e.preventDefault();
          const nuevo = f.email.trim().toLowerCase();
          if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(nuevo)) return setMsj({ texto: 'Ese email no parece válido.', ok: false });
          if (nuevo === email.toLowerCase()) return setMsj({ texto: 'Ese ya es tu email.', ok: false });
          hacer(() => cambiarEmail(f.actual, nuevo), `Te mandamos un link a ${nuevo}. El email cambia cuando lo toques; después volvé a entrar.`);
        }}>
          <input className="campo" type="email" autoFocus placeholder="Email nuevo" aria-label="Email nuevo" value={f.email} onChange={e => cambiar('email', e.target.value)} />
          <input className="campo" type="password" placeholder="Tu contraseña actual" aria-label="Contraseña actual" autoComplete="current-password" value={f.actual} onChange={e => cambiar('actual', e.target.value)} />
          <button className="btn btn-sm btn-pri" disabled={ocupado}>{ocupado ? 'Enviando…' : 'Mandarme el link'}</button>
        </form>
      )}

      {/* Contraseña (las cuentas de Google no tienen contraseña en Al día) */}
      {!conGoogle && <div className="aj-fila">
        <div><b>Contraseña</b><p className="aviso">••••••••</p></div>
        <button className="btn btn-sm" onClick={() => abrir('clave')}>{abierto === 'clave' ? 'Cancelar' : 'Cambiar'}</button>
      </div>}
      {abierto === 'clave' && (
        <form className="aj-form aj-form-col" onSubmit={e => {
          e.preventDefault();
          if (f.nueva.length < 6) return setMsj({ texto: 'La contraseña nueva tiene que tener al menos 6 caracteres.', ok: false });
          if (f.nueva !== f.repetir) return setMsj({ texto: 'Las contraseñas nuevas no coinciden.', ok: false });
          hacer(() => cambiarContrasena(f.actual, f.nueva), 'Contraseña actualizada.');
        }}>
          <input className="campo" type="password" autoFocus placeholder="Contraseña actual" aria-label="Contraseña actual" autoComplete="current-password" value={f.actual} onChange={e => cambiar('actual', e.target.value)} />
          <input className="campo" type="password" placeholder="Contraseña nueva" aria-label="Contraseña nueva" autoComplete="new-password" value={f.nueva} onChange={e => cambiar('nueva', e.target.value)} />
          <input className="campo" type="password" placeholder="Repetí la contraseña nueva" aria-label="Repetir contraseña nueva" autoComplete="new-password" value={f.repetir} onChange={e => cambiar('repetir', e.target.value)} />
          <div className="aj-form-pie">
            <button type="button" className="link-btn" onClick={() => hacer(() => mandarMailContrasena(email), `Te mandamos un mail a ${email} para elegir una contraseña nueva.`)}>
              ¿No te acordás de la actual? Te mando un mail
            </button>
            <button className="btn btn-sm btn-pri" disabled={ocupado}>{ocupado ? 'Guardando…' : 'Cambiar contraseña'}</button>
          </div>
        </form>
      )}

    </>
  );
}
