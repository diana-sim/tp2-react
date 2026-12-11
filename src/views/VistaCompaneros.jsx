import { useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import Mascota from '../components/Mascota.jsx';
import Equipos from '../components/Equipos.jsx';
import { useDatosApp } from '../lib/contexto.js';
import { nombreVisible } from '../lib/personas.js';

const EMAIL_VALIDO = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

// Sección "Compañeros" (v5.1): contactos con solicitud, como en una red social.
// contactos = [{ id, de, para, estado, info: { uid: { email, nombre } } }]
// Cada contacto se muestra desde mi lado: "otro" es la persona que no soy yo.
export default function VistaCompaneros({ uid, miEmail, miNombre, contactos, tareas, onEnviar, onAceptar, onBorrar, onGuardarEquipos }) {
  const { equipos } = useDatosApp();
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [confirmando, setConfirmando] = useState(null); // id del compañero que estás por eliminar

  const conOtro = contactos.map(c => {
    const otro = c.miembros.find(m => m !== uid);
    return { ...c, otro, ficha: c.info?.[otro] || {} };
  });
  const recibidas = conOtro.filter(c => c.estado === 'pendiente' && c.para === uid);
  const enviadas = conOtro.filter(c => c.estado === 'pendiente' && c.de === uid);
  const companeros = conOtro.filter(c => c.estado === 'aceptada')
    .sort((a, b) => nombreVisible(a.ficha).localeCompare(nombreVisible(b.ficha), 'es'));

  // Cuántas entregas comparto con cada compañero
  const compartidas = otro => tareas.filter(t => (t.miembros || []).includes(otro)).length;

  const enviar = async e => {
    e.preventDefault();
    const buscado = email.trim().toLowerCase();
    if (!buscado) return;
    if (!EMAIL_VALIDO.test(buscado)) return setError('Ese email no parece válido.');
    if (buscado === (miEmail || '').toLowerCase()) return setError('Ese es tu email.');
    const ya = conOtro.find(c => (c.ficha.email || '').toLowerCase() === buscado);
    if (ya) return setError(ya.estado === 'aceptada' ? 'Ya es tu compañero.' : 'Ya hay una solicitud pendiente con esa persona.');
    setError('');
    setEnviando(true);
    const resultado = await onEnviar(buscado); // devuelve un texto de error o null
    setEnviando(false);
    if (resultado) setError(resultado);
    else setEmail('');
  };

  return (
    <>
      <div className="head">
        <div>
          <h1>Compañeros</h1>
          <p className="sub">Agregá a tu gente de cursada para invitarla a entregas sin escribir su email cada vez.</p>
        </div>
      </div>

      <div className="card">
        <div className="card-h"><h2>Agregar un compañero</h2></div>
        {error && <p className="error">{error}</p>}
        <form className="fila-horas" onSubmit={enviar}>
          <input className="campo crece" type="email" placeholder="email@de.tu.companero" aria-label="Email del compañero"
                 value={email} onChange={e => { setEmail(e.target.value); setError(''); }} />
          <button className="btn btn-pri btn-sm" type="submit" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar solicitud'}</button>
        </form>
        <p className="aviso">Tiene que tener cuenta en Al día. Le llega una solicitud y decide si acepta.</p>
      </div>

      {recibidas.length > 0 && (
        <div className="card solicitudes">
          <div className="card-h"><h2>Te quieren agregar</h2><span className="nota">{recibidas.length}</span></div>
          {recibidas.map(c => (
            <div className="contacto" key={c.id}>
              <Avatar uid={c.otro} ficha={c.ficha} />
              <span className="contacto-txt"><b>{nombreVisible(c.ficha)}</b><span className="nota">{c.ficha.email}</span></span>
              <button className="btn btn-sm" onClick={() => onBorrar(c, 'rechazar')}>Rechazar</button>
              <button className="btn btn-sm btn-pri" onClick={() => onAceptar(c)}>Aceptar</button>
            </div>
          ))}
        </div>
      )}

      <div className="card">
        <div className="card-h"><h2>Tus compañeros</h2><span className="nota">{companeros.length}</span></div>
        {companeros.length === 0 ? (
          <div className="vacio con-mascota">
            <Mascota pose="festejando" tamano={80} />
            <p>Todavía no agregaste a nadie. Empezá por quien hace los TPs con vos.</p>
          </div>
        ) : (
          <div className="companeros">
            {companeros.map(c => {
              const n = compartidas(c.otro);
              return (
                <div className="companero" key={c.id}>
                  <Avatar uid={c.otro} ficha={c.ficha} clase="avatar-l" />
                  <b className="companero-n">{nombreVisible(c.ficha)}</b>
                  <span className="nota companero-e">{c.ficha.email}</span>
                  <span className="companero-meta">{n ? `${n} ${n === 1 ? 'entrega compartida' : 'entregas compartidas'}` : 'Sin entregas compartidas'}</span>
                  {confirmando === c.id ? (
                    <span className="companero-conf">
                      <button className="link-btn" onClick={() => setConfirmando(null)}>Cancelar</button>
                      <button className="link-btn perfil-salir" onClick={() => { onBorrar(c, 'eliminar'); setConfirmando(null); }}>Eliminar</button>
                    </span>
                  ) : (
                    <button className="link-btn companero-quitar" onClick={() => setConfirmando(c.id)}>Eliminar</button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Equipos yo={{ uid, email: miEmail, nombre: miNombre }} equipos={equipos} companeros={companeros.map(c => ({ uid: c.otro, ...c.ficha }))} onGuardar={onGuardarEquipos} />

      {enviadas.length > 0 && (
        <div className="card">
          <div className="card-h"><h2>Solicitudes enviadas</h2><span className="nota">esperando respuesta</span></div>
          {enviadas.map(c => (
            <div className="contacto" key={c.id}>
              <Avatar uid={c.otro} ficha={c.ficha} clase="avatar-pendiente" />
              <span className="contacto-txt"><b>{nombreVisible(c.ficha)}</b><span className="nota">{c.ficha.email}</span></span>
              <button className="btn btn-sm" onClick={() => onBorrar(c, 'cancelar')}>Cancelar</button>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
