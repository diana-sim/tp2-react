import { useState } from 'react';
import Avatar from './Avatar.jsx';
import Mascota from './Mascota.jsx';
import { nombreVisible } from '../lib/personas.js';

// Equipos (v5.1): grupos de compañeros con nombre, para invitar a todos juntos a una entrega.
// Son tuyos (se guardan en tus preferencias): los demás no ven el equipo, les llega la invitación.
// equipos = [{ id, nombre, personas: [{ uid, email, nombre }] }] · companeros = [{ uid, email, nombre }]
// yo = { uid, email, nombre }: vos también sos parte del equipo, aunque no te guardemos en la lista.
// onGuardar(lista de equipos como { id, nombre, miembros: [uid] }) → Promise<bool>
export default function Equipos({ yo, equipos, companeros, onGuardar }) {
  const [editando, setEditando] = useState(null); // { id, nombre, miembros: Set } o null
  const [error, setError] = useState('');

  const aGuardar = lista => lista.map(e => ({ id: e.id, nombre: e.nombre, miembros: e.personas.map(p => p.uid) }));

  const nuevo = () => { setError(''); setEditando({ id: crypto.randomUUID(), nombre: '', miembros: new Set(), esNuevo: true }); };
  const editar = eq => { setError(''); setEditando({ id: eq.id, nombre: eq.nombre, miembros: new Set(eq.personas.map(p => p.uid)) }); };

  const alternar = uid => {
    const copia = new Set(editando.miembros);
    if (copia.has(uid)) copia.delete(uid);
    else copia.add(uid);
    setEditando({ ...editando, miembros: copia });
  };

  const guardar = async e => {
    e.preventDefault();
    const nombre = editando.nombre.trim();
    if (!nombre) return setError('Ponele un nombre al equipo.');
    if (editando.miembros.size === 0) return setError('Elegí al menos un compañero.');
    if (equipos.some(x => x.id !== editando.id && x.nombre.toLowerCase() === nombre.toLowerCase())) return setError('Ya tenés un equipo con ese nombre.');
    const actualizado = { id: editando.id, nombre, miembros: [...editando.miembros] };
    const lista = aGuardar(equipos.filter(x => x.id !== editando.id));
    if (await onGuardar([...lista, actualizado])) setEditando(null);
    else setError('No se pudo guardar el equipo.');
  };

  const borrar = async id => { await onGuardar(aGuardar(equipos.filter(x => x.id !== id))); setEditando(null); };

  return (
    <div className="card">
      <div className="card-h">
        <h2>Equipos</h2>
        {!editando && companeros.length > 0 && <button className="btn btn-sm" onClick={nuevo}>+ Nuevo equipo</button>}
      </div>

      {companeros.length === 0 && <p className="aviso">Cuando tengas compañeros, vas a poder armar equipos para invitarlos a todos juntos a una entrega.</p>}

      {editando && (
        <form className="equipo-form" onSubmit={guardar}>
          {error && <p className="error">{error}</p>}
          <label className="lbl-c" htmlFor="eq-nombre">Nombre del equipo</label>
          <input id="eq-nombre" className="campo" placeholder="Ej: Grupo TP Frontend" autoFocus
                 value={editando.nombre} onChange={e => { setEditando({ ...editando, nombre: e.target.value }); setError(''); }} />
          <span className="lbl-c">Integrantes</span>
          <div className="equipo-elegir">
            {companeros.map(c => (
              <label key={c.uid} className={'equipo-op' + (editando.miembros.has(c.uid) ? ' on' : '')}>
                <input type="checkbox" checked={editando.miembros.has(c.uid)} onChange={() => alternar(c.uid)} />
                <Avatar uid={c.uid} ficha={c} clase="avatar-sm" />
                <span>{nombreVisible(c)}</span>
              </label>
            ))}
          </div>
          <div className="fila-f">
            {!editando.esNuevo && <button type="button" className="btn btn-sm btn-peligro" onClick={() => borrar(editando.id)}>Eliminar equipo</button>}
            <span className="crece"></span>
            <button type="button" className="btn btn-sm" onClick={() => setEditando(null)}>Cancelar</button>
            <button type="submit" className="btn btn-sm btn-pri">Guardar equipo</button>
          </div>
        </form>
      )}

      {!editando && equipos.length > 0 && (
        <div className="equipos">
          {equipos.map(eq => (
            <button key={eq.id} className="equipo" onClick={() => editar(eq)} title="Editar equipo">
              <span className="avatares">{[yo, ...eq.personas].slice(0, 5).map(p => <Avatar key={p.uid} uid={p.uid} ficha={p} clase="avatar-sm" />)}</span>
              <b>{eq.nombre}</b>
              {/* +1: vos también estás en el equipo */}
              <span className="nota">{eq.personas.length + 1} integrantes</span>
            </button>
          ))}
        </div>
      )}
      {!editando && equipos.length === 0 && companeros.length > 0 && (
        <div className="con-mascota equipos-vacio">
          <Mascota pose="pensando" tamano={72} />
          <p className="aviso">Armá un equipo (por ejemplo, tu grupo de TP) y después invitalo entero al crear una entrega.</p>
        </div>
      )}
    </div>
  );
}
