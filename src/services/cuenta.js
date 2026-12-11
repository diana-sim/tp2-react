// Mi cuenta (v6): cambiar contraseña, cambiar email, restablecer contraseña, resetear y borrar la cuenta.
// Firebase pide haber iniciado sesión hace poco para estas acciones; por eso cada una pide
// la contraseña actual y "re-autentica" (reauthenticateWithCredential) antes de hacerla.
// v6: si la cuenta es de Google no hay contraseña: se confirma con la ventanita de Google.
import {
  EmailAuthProvider, reauthenticateWithCredential, updatePassword, verifyBeforeUpdateEmail,
  deleteUser, GoogleAuthProvider, reauthenticateWithPopup,
} from 'firebase/auth';
import { collection, deleteDoc, doc, getDocs, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase.js';
import { leerTareas, borrarTarea, quitarMiembro, leerInvitaciones, rechazarInvitacion } from './tareas.js';
import { leerContactos, borrarContacto } from './contactos.js';
import { esCuentaGoogle } from './auth.js';

const reautenticar = contrasenaActual => {
  const u = auth.currentUser;
  if (esCuentaGoogle(u)) return reauthenticateWithPopup(u, new GoogleAuthProvider());
  return reauthenticateWithCredential(u, EmailAuthProvider.credential(u.email, contrasenaActual));
};

export async function cambiarContrasena(actual, nueva) {
  await reautenticar(actual);
  await updatePassword(auth.currentUser, nueva);
}

// El email no cambia en el momento: Firebase manda un link al email NUEVO y recién al tocarlo se cambia.
// Así nadie puede poner un email que no es suyo. Al volver a entrar, la app actualiza el directorio solo.
export async function cambiarEmail(actual, nuevoEmail) {
  await reautenticar(actual);
  await verifyBeforeUpdateEmail(auth.currentUser, nuevoEmail);
}

// Para quien no se acuerda de su contraseña: le llega un mail para elegir una nueva.
export { mandarMailContrasena } from './auth.js';

// Las entregas: las tuyas se eliminan para todos; de las compartidas salís. También rechaza tus invitaciones.
async function borrarEntregas(uid) {
  for (const t of await leerTareas(uid)) {
    if (t.propietario === uid) await borrarTarea(t.id);
    else await quitarMiembro(t, uid);
  }
  for (const t of await leerInvitaciones(uid)) await rechazarInvitacion(t.id, uid);
}

// Resetear la cuenta: empezar de cero sin perder la cuenta.
// Se van tus entregas, materias, colores y equipos. Quedan tu nombre, foto, compañeros y el tema.
export async function resetearCuenta(actual) {
  await reautenticar(actual);
  const uid = auth.currentUser.uid;
  await borrarEntregas(uid);
  await setDoc(doc(db, 'usuarios', uid, 'config', 'preferencias'),
    { materias: [], coloresMaterias: {}, equipos: [] }, { merge: true });
}

// Borrar la cuenta: primero los datos (mientras todavía hay permiso), al final la cuenta.
//   - Entregas que creaste: se eliminan para todos.
//   - Entregas que te compartieron: salís de ellas.
//   - Solicitudes recibidas, compañeros, preferencias y tu ficha del directorio: se borran.
export async function borrarCuenta(actual) {
  await reautenticar(actual);
  const uid = auth.currentUser.uid;

  await borrarEntregas(uid);
  for (const c of await leerContactos(uid)) await borrarContacto(c.id);

  // Restos de la v1/v2 (las entregas viejas quedaban dentro del usuario) y las preferencias.
  for (const d of (await getDocs(collection(db, 'usuarios', uid, 'tareas'))).docs) await deleteDoc(d.ref);
  await deleteDoc(doc(db, 'usuarios', uid, 'config', 'preferencias'));
  await deleteDoc(doc(db, 'usuarios', uid));

  await deleteUser(auth.currentUser);
}
