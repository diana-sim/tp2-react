// TODO lo de cuentas de usuario (login, registro, salir) está en este archivo.
// Usa Firebase Authentication con email y contraseña, y desde la v6 también con Google.
import {
  createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut, onAuthStateChanged,
  GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail,
} from 'firebase/auth';
import { auth } from '../firebase.js';

// SESIÓN: Firebase avisa cada vez que alguien entra o sale.
// Llama a alCambiar(usuario) con el usuario conectado, o con null si no hay nadie.
// Devuelve una función para dejar de escuchar.
export function escucharSesion(alCambiar) {
  return onAuthStateChanged(auth, alCambiar);
}

// SIGNUP: crea la cuenta y deja a la persona conectada.
export function registrarse(email, contrasena) {
  return createUserWithEmailAndPassword(auth, email, contrasena);
}

// LOGIN
export function ingresar(email, contrasena) {
  return signInWithEmailAndPassword(auth, email, contrasena);
}

// LOGIN CON GOOGLE (v6): abre la ventanita de Google para elegir la cuenta.
// Si es la primera vez, Firebase crea la cuenta solo; si ya había una con ese email, entra a esa.
export function ingresarConGoogle() {
  const proveedor = new GoogleAuthProvider();
  proveedor.setCustomParameters({ prompt: 'select_account' }); // siempre deja elegir la cuenta
  return signInWithPopup(auth, proveedor);
}

// ¿Esta cuenta entra solo con Google? (no tiene contraseña propia en Al día)
export const esCuentaGoogle = usuario =>
  Boolean(usuario?.providerData?.some(p => p.providerId === 'google.com')) &&
  !usuario.providerData.some(p => p.providerId === 'password');

// "¿Olvidaste tu contraseña?": Firebase manda un mail con un link para elegir otra.
export const mandarMailContrasena = email => sendPasswordResetEmail(auth, email);

// LOGOUT
export function salir() {
  return signOut(auth);
}

// Firebase devuelve errores en inglés con un código (ej: 'auth/weak-password').
// Los traducimos a mensajes claros.
export function mensajeDeError(error) {
  const mensajes = {
    'auth/invalid-email': 'El email no es válido.',
    'auth/invalid-credential': 'El email o la contraseña no coinciden.',
    'auth/user-not-found': 'El email o la contraseña no coinciden.',
    'auth/wrong-password': 'El email o la contraseña no coinciden.',
    'auth/email-already-in-use': 'Ya hay una cuenta con ese email. Probá ingresar.',
    'auth/weak-password': 'La contraseña tiene que tener al menos 6 caracteres.',
    'auth/too-many-requests': 'Demasiados intentos. Esperá un ratito y probá de nuevo.',
    'auth/network-request-failed': 'No hay conexión. Revisá tu internet.',
    // v6: Mi cuenta
    'auth/missing-password': 'Escribí tu contraseña actual.',
    'auth/requires-recent-login': 'Por seguridad, cerrá sesión, volvé a entrar y probá de nuevo.',
    'auth/operation-not-allowed': 'Firebase no permite este cambio: revisá que la verificación de email esté activada.',
    // v6: Google
    'auth/popup-blocked': 'El navegador bloqueó la ventana de Google. Permití las ventanas emergentes y probá de nuevo.',
    'auth/unauthorized-domain': 'Este sitio todavía no está autorizado para entrar con Google (Firebase → Authentication → Dominios autorizados).',
    'auth/account-exists-with-different-credential': 'Ya hay una cuenta con ese email. Entrá con tu email y contraseña.',
    'auth/user-mismatch': 'Elegiste otra cuenta de Google. Usá la misma con la que entraste.',
  };
  return mensajes[error.code] || 'Algo salió mal. Probá de nuevo.';
}
