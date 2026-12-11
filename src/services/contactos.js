// Compañeros (v5.1): contactos con solicitud, como en una red social.
//
//   contactos/{uidA_uidB}  →  {
//     miembros: [de, para],                 lo que miran las reglas y la consulta
//     de, para,                             quién envió y quién recibe
//     info: { uid: { email, nombre } },     para mostrar sin otra consulta
//     estado: 'pendiente' | 'aceptada',
//     creada
//   }
//
// El id es "uidA_uidB" con los dos uid ordenados: así entre dos personas hay UN solo
// documento, lo mande quien lo mande (no se pueden duplicar solicitudes).
import { collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, setDoc, updateDoc, where } from 'firebase/firestore';
import { db } from '../firebase.js';

const idPar = (a, b) => [a, b].sort().join('_');

// Todas mis relaciones (pendientes y aceptadas) en una sola consulta.
export async function leerContactos(uid) {
  const r = await getDocs(query(collection(db, 'contactos'), where('miembros', 'array-contains', uid)));
  return r.docs.map(d => ({ id: d.id, ...d.data() }));
}

// En vivo: avisa cada vez que cambia alguna relación (llega una solicitud, la aceptan, la borran).
// onSnapshot deja la consulta "escuchando": Firestore manda los datos al principio y en cada cambio.
// Devuelve la función para dejar de escuchar (la usamos como limpieza del useEffect).
export function escucharContactos(uid, alCambiar, alFallar) {
  return onSnapshot(
    query(collection(db, 'contactos'), where('miembros', 'array-contains', uid)),
    r => alCambiar(r.docs.map(d => ({ id: d.id, ...d.data() }))),
    alFallar,
  );
}

// Envía una solicitud. Si la otra persona ya me había mandado una, la acepta directamente.
// Devuelve el contacto como quedó.
export async function enviarSolicitudContacto(yo, miFicha, persona) {
  const ref = doc(db, 'contactos', idPar(yo, persona.uid));
  const previo = await getDoc(ref);
  if (previo.exists()) {
    const c = { id: previo.id, ...previo.data() };
    if (c.estado === 'pendiente' && c.para === yo) {
      await updateDoc(ref, { estado: 'aceptada' });
      return { ...c, estado: 'aceptada' };
    }
    return c; // ya eran contactos o ya estaba enviada
  }
  const nuevo = {
    miembros: [yo, persona.uid], de: yo, para: persona.uid, estado: 'pendiente', creada: Date.now(),
    info: { [yo]: miFicha, [persona.uid]: { email: persona.email, nombre: persona.nombre || '' } },
  };
  await setDoc(ref, nuevo);
  return { id: ref.id, ...nuevo };
}

export const aceptarContacto = id => updateDoc(doc(db, 'contactos', id), { estado: 'aceptada' });

// Rechazar, cancelar una enviada o eliminar un compañero: en los tres casos se borra el documento.
export const borrarContacto = id => deleteDoc(doc(db, 'contactos', id));
