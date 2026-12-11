import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'
import { initializeAppCheck, ReCaptchaEnterpriseProvider } from 'firebase/app-check'

// Leemos las claves del archivo .env
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

// Nos conectamos a nuestro proyecto de Firebase
export const app = initializeApp(firebaseConfig)

// App Check (v5): prueba que los pedidos vienen de nuestra app y no de otra web.
// Firebase AI Logic (la IA que lee el plan de estudios) lo exige.
// En desarrollo usamos un "token de depuración": la consola del navegador lo muestra la
// primera vez y hay que registrarlo en Firebase → App Check → Administrar tokens de depuración.
const RECAPTCHA_SITE_KEY = import.meta.env.VITE_RECAPTCHA_SITE_KEY
if (import.meta.env.DEV) self.FIREBASE_APPCHECK_DEBUG_TOKEN = true
if (RECAPTCHA_SITE_KEY) {
  // Proveedor: Fraud Defense (ex reCAPTCHA Enterprise). Google dejó de admitir el reCAPTCHA "clásico" en App Check.
  initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(RECAPTCHA_SITE_KEY), isTokenAutoRefreshEnabled: true })
}

// Exportamos lo que vamos a usar en la app
export const db = getFirestore(app) // la base de datos
export const auth = getAuth(app)    // el login con email