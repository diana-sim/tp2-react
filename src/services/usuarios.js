// Directorio de personas. Es nuevo en la v3 y existe por un solo motivo:
// para compartir una entrega con alguien hay que poder encontrarlo por su email.
//
//   usuarios/{uid}  →  { email, nombre, foto? }   (foto: desde v5.1)
//
// Cada persona deja su ficha acá al iniciar sesión. Las reglas de Firestore
// permiten leer este directorio a cualquiera que tenga sesión iniciada
// (hace falta para buscar), pero escribir solo la propia ficha.
import { collection, deleteField, doc, getDoc, getDocs, limit, query, setDoc, where } from 'firebase/firestore';
import { db } from '../firebase.js';

// Guarda o actualiza la ficha de quien está conectado. Se llama al entrar.
// merge: true → no pisa lo que ya estaba guardado.
export function registrarUsuario(uid, email, nombre = '') {
  const ficha = { email: (email || '').toLowerCase() };
  if (nombre) ficha.nombre = nombre;
  return setDoc(doc(db, 'usuarios', uid), ficha, { merge: true });
}

// Busca una persona por su email para invitarla a una entrega.
// Devuelve { uid, email, nombre } o null si esa persona no tiene cuenta todavía.
export async function buscarPorEmail(email) {
  const buscado = (email || '').trim().toLowerCase();
  if (!buscado) return null;
  const resultado = await getDocs(
    query(collection(db, 'usuarios'), where('email', '==', buscado), limit(1)),
  );
  if (resultado.empty) return null;
  const encontrado = resultado.docs[0];
  return { uid: encontrado.id, email: buscado, ...encontrado.data() };
}

// Foto de perfil (v5.1): data URL de ~10 KB, o null para quitarla.
export function guardarFoto(uid, foto) {
  return setDoc(doc(db, 'usuarios', uid), { foto: foto || deleteField() }, { merge: true });
}

// Fichas de varias personas a la vez (para mostrar sus fotos). Devuelve { uid: { email, nombre, foto } }.
// Si alguna falla, se ignora: sin foto se muestran las iniciales.
export async function leerFichas(uids) {
  const resultados = await Promise.allSettled(uids.map(u => getDoc(doc(db, 'usuarios', u))));
  const fichas = {};
  resultados.forEach((r, i) => { fichas[uids[i]] = r.status === 'fulfilled' && r.value.exists() ? r.value.data() : {}; });
  return fichas;
}
