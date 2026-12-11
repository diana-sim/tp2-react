import { useEffect, useRef, useState } from 'react';
import Avatar from './Avatar.jsx';
import { prepararFoto, ErrorFoto } from '../lib/imagen.js';

// Opciones del selector de datos de prueba (solo para desarrollo).
// Tema de colores (v5.1). 'sistema' sigue lo que tenga elegido la compu o el celular.
const TEMAS = [
  { clave: 'claro', texto: 'Claro' },
  { clave: 'oscuro', texto: 'Oscuro' },
  { clave: 'sistema', texto: 'Auto' },
];

const MODOS = [
  { clave: 'real', texto: 'Reales' },
  { clave: 'vacio', texto: 'Vacía' },
  { clave: 'demo', texto: 'Ejemplos' },
];

// Perfil abajo del menú lateral (como en Notion): avatar + nombre + email.
// Al tocarlo se abre un menú con: editar nombre, datos de prueba (solo dev) y cerrar sesión.
export default function Perfil({ uid, nombre, email, onCambiarNombre, onSalir, modo, onCambiarModo, onMisMaterias, tema, onCambiarTema, tieneFoto, onCambiarFoto }) {
  const [abierto, setAbierto] = useState(false);
  const [editando, setEditando] = useState(false);
  const [nuevoNombre, setNuevoNombre] = useState(nombre);
  const caja = useRef(null); // referencia al elemento, para saber si un clic fue afuera
  const archivo = useRef(null); // input de archivo oculto para la foto
  const [errorFoto, setErrorFoto] = useState('');
  const [subiendo, setSubiendo] = useState(false);

  // Cerrar el menú al hacer clic afuera o apretar Escape
  useEffect(() => {
    if (!abierto) return;
    const alClic = e => caja.current && !caja.current.contains(e.target) && setAbierto(false);
    const alTecla = e => e.key === 'Escape' && setAbierto(false);
    document.addEventListener('mousedown', alClic);
    document.addEventListener('keydown', alTecla);
    return () => {
      document.removeEventListener('mousedown', alClic);
      document.removeEventListener('keydown', alTecla);
    };
  }, [abierto]);

  const ficha = { nombre, email };

  // Foto: se recorta y achica en el navegador, y se guarda en Firestore (v5.1)
  const elegirFoto = async e => {
    const elegido = e.target.files?.[0];
    e.target.value = '';
    if (!elegido) return;
    setErrorFoto('');
    setSubiendo(true);
    try {
      const foto = await prepararFoto(elegido);
      if (!(await onCambiarFoto(foto))) setErrorFoto('No se pudo guardar la foto.');
    } catch (err) {
      setErrorFoto(err instanceof ErrorFoto ? err.message : 'No se pudo usar esa imagen.');
    } finally {
      setSubiendo(false);
    }
  };

  const guardarNombre = async e => {
    e.preventDefault();
    if (!nuevoNombre.trim()) return;
    if (await onCambiarNombre(nuevoNombre.trim())) setEditando(false);
  };

  return (
    <div className="perfil" ref={caja}>
      <button className="perfil-btn" onClick={() => { setAbierto(!abierto); setEditando(false); setNuevoNombre(nombre); }}
              aria-expanded={abierto} aria-label="Abrir menú de perfil">
        <Avatar uid={uid} ficha={ficha} />
        {/* En el botón va solo el nombre: los emails pueden ser muy largos.
            El email completo se ve al abrir el menú. */}
        <span className="perfil-txt">
          <span className="perfil-nom">{nombre || 'Mi perfil'}</span>
        </span>
        <span className="perfil-flecha" aria-hidden="true">⌃</span>
      </button>

      {abierto && (
        <div className="perfil-menu" role="menu">
          <div className="perfil-cab">
            <Avatar uid={uid} ficha={ficha} clase="avatar-g" />
            <div>
              <div className="perfil-nom">{nombre || 'Sin nombre'}</div>
              {/* <wbr /> marca dónde puede cortar la línea: antes del @, así un email largo queda
                  "nombre" arriba y "@dominio.com" abajo, en vez de cortarse por la mitad */}
              <div className="perfil-mail perfil-mail-completo">
                {email.split('@')[0]}<wbr />{email.includes('@') && '@' + email.split('@')[1]}
              </div>
            </div>
          </div>

          {editando ? (
            <form className="perfil-form" onSubmit={guardarNombre}>
              <input className="campo" autoFocus placeholder="¿Cómo te llamás?" aria-label="Tu nombre"
                     value={nuevoNombre} onChange={e => setNuevoNombre(e.target.value)} />
              <button className="btn btn-sm btn-pri" type="submit">Guardar</button>
            </form>
          ) : (
            <button className="perfil-op" onClick={() => setEditando(true)}>
              {nombre ? 'Cambiar mi nombre' : 'Agregar mi nombre'}
            </button>
          )}

          <input ref={archivo} type="file" accept="image/*" hidden onChange={elegirFoto} />
          <button className="perfil-op" disabled={subiendo} onClick={() => archivo.current.click()}>
            {subiendo ? 'Subiendo foto…' : tieneFoto ? 'Cambiar foto' : 'Agregar foto'}
          </button>
          {tieneFoto && !subiendo && <button className="perfil-op" onClick={() => onCambiarFoto(null)}>Quitar foto</button>}
          {errorFoto && <p className="error error-sub">{errorFoto}</p>}

          <button className="perfil-op" onClick={() => { setAbierto(false); onMisMaterias(); }}>Mis materias</button>

          <div className="tema">
            <span className="dev-l">Tema</span>
            <div className="dev-ops">
              {TEMAS.map(t => (
                <button key={t.clave} className={'dev-op' + (tema === t.clave ? ' on' : '')} onClick={() => onCambiarTema(t.clave)}>
                  {t.texto}
                </button>
              ))}
            </div>
          </div>

          {/* modo === null en producción: el selector de datos de prueba no se muestra */}
          {modo && (
            <div className="dev">
              <span className="dev-l">Dev · datos</span>
              <div className="dev-ops">
                {MODOS.map(m => (
                  <button key={m.clave} className={'dev-op' + (modo === m.clave ? ' on' : '')}
                          onClick={() => { onCambiarModo(m.clave); setAbierto(false); }}>
                    {m.texto}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="perfil-sep"></div>
          <button className="perfil-op perfil-salir" onClick={onSalir}>Cerrar sesión</button>
        </div>
      )}
    </div>
  );
}
