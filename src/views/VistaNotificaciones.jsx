import { useState } from 'react';
import Avatar from '../components/Avatar.jsx';
import Mascota from '../components/Mascota.jsx';
import TagMateria from '../components/TagMateria.jsx';
import Icono from '../components/Icono.jsx';
import { fmtFecha } from '../lib/formato.js';
import { nombreVisible } from '../lib/personas.js';

// Notificaciones (v6): en un solo lugar, las solicitudes para sumarte a entregas compartidas
// y las de compañeros. Antes las de entregas aparecían arriba de cada pantalla.
// invitaciones = entregas donde estoy en "invitados" · contactos = solicitudes de compañeros que recibí
export default function VistaNotificaciones({ uid, invitaciones, contactos, onAceptarEntrega, onRechazarEntrega, onAceptarCompanero, onRechazarCompanero }) {
  const [ocupada, setOcupada] = useState(null);
  const responder = async (id, accion) => { setOcupada(id); await accion(); setOcupada(null); };
  const total = invitaciones.length + contactos.length;

  return (
    <>
      <div className="head">
        <div>
          <h1>Notificaciones</h1>
          <p className="sub">{total ? `${total} ${total === 1 ? 'solicitud esperando' : 'solicitudes esperando'} tu respuesta` : 'Nada pendiente'}</p>
        </div>
      </div>

      {total === 0 ? (
        <div className="card vacio con-mascota">
          <Mascota pose="festejando" tamano={80} />
          <div><h3>¡Estás al día!</h3><p>Cuando alguien te invite a una entrega o quiera sumarte como compañero, lo vas a ver acá.</p></div>
        </div>
      ) : (
        <div className="card notis">
          {invitaciones.map(t => {
            const quien = t.invitadosInfo?.[uid]?.invitadoPor || 'Alguien';
            return (
              <div className="noti" key={'e' + t.id}>
                <span className="noti-ico noti-entrega"><Icono nombre="sobre" tamano={17} /></span>
                <div className="noti-txt">
                  <p><b>{quien}</b> te invitó a la entrega <b>{t.titulo}</b></p>
                  <p className="solicitud-meta">
                    <TagMateria materia={t.materia} />
                    <span>{t.fechaEntrega ? `entrega ${fmtFecha(t.fechaEntrega)}` : 'sin fecha'}</span>
                    <span>{t.miembros.length} {t.miembros.length === 1 ? 'persona' : 'personas'}</span>
                  </p>
                </div>
                <div className="solicitud-btns">
                  <button className="btn btn-sm" disabled={ocupada === t.id} onClick={() => responder(t.id, () => onRechazarEntrega(t))}>Rechazar</button>
                  <button className="btn btn-sm btn-pri" disabled={ocupada === t.id} onClick={() => responder(t.id, () => onAceptarEntrega(t))}>Aceptar</button>
                </div>
              </div>
            );
          })}
          {contactos.map(c => {
            const otro = c.miembros.find(m => m !== uid);
            const ficha = c.info?.[otro] || {};
            return (
              <div className="noti" key={'c' + c.id}>
                <Avatar uid={otro} ficha={ficha} />
                <div className="noti-txt">
                  <p><b>{nombreVisible(ficha)}</b> quiere sumarte como compañero</p>
                  <p className="solicitud-meta"><span>{ficha.email}</span></p>
                </div>
                <div className="solicitud-btns">
                  <button className="btn btn-sm" disabled={ocupada === c.id} onClick={() => responder(c.id, () => onRechazarCompanero(c))}>Rechazar</button>
                  <button className="btn btn-sm btn-pri" disabled={ocupada === c.id} onClick={() => responder(c.id, () => onAceptarCompanero(c))}>Aceptar</button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
