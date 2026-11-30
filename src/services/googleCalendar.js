// Google Calendar (API externa, v4).
// Agrega una entrega como evento de todo el día en el calendario de la persona.
//
// Cómo funciona:
//   1. Cargamos la librería de Google para iniciar sesión (Google Identity Services).
//   2. La persona elige su cuenta de Google y da permiso para crear eventos.
//   3. Google nos da un "token" (un permiso temporal, dura ~1 hora).
//   4. Con ese token llamamos a la API de Calendar con fetch.
// No hay claves secretas: solo el "ID de cliente", que es público (VITE_GOOGLE_CLIENT_ID).

const CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID;
// Permiso mínimo: crear y modificar eventos. No puede leer el resto del calendario.
const PERMISO = 'https://www.googleapis.com/auth/calendar.events';
const API = 'https://www.googleapis.com/calendar/v3/calendars/primary/events';
const URL_APP = 'https://tp2-react-tarrago-sim.vercel.app';

export const calendarConfigurado = Boolean(CLIENT_ID);

let token = null;        // el permiso que nos dio Google
let venceEn = 0;         // cuándo deja de servir (en milisegundos)
let libreria = null;     // promesa de la carga del script de Google

// ¿Ya dio permiso en esta sesión? (sirve para no abrir la ventanita de Google en momentos raros)
export const tienePermiso = () => Boolean(token) && Date.now() < venceEn;

// Carga el script de Google una sola vez.
function cargarLibreria() {
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  if (!libreria) {
    libreria = new Promise((resolver, rechazar) => {
      const script = document.createElement('script');
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.onload = resolver;
      script.onerror = () => { libreria = null; rechazar(new Error('No se pudo cargar Google')); };
      document.head.appendChild(script);
    });
  }
  return libreria;
}

// La cargamos apenas abre la app: el navegador solo deja abrir la ventanita de Google
// justo después de un clic, así que no podemos esperar a que se descargue en ese momento.
export const prepararGoogle = () => (calendarConfigurado ? cargarLibreria().catch(() => {}) : null);

// Pide permiso a la persona (abre la ventanita de Google). Si ya tenemos un token vigente, lo reusa.
async function pedirPermiso() {
  if (token && Date.now() < venceEn) return token;
  await cargarLibreria();
  return new Promise((resolver, rechazar) => {
    const cliente = window.google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: PERMISO,
      callback: r => {
        if (r.error) return rechazar(new Error(r.error));
        token = r.access_token;
        venceEn = Date.now() + (r.expires_in - 60) * 1000; // un minuto de margen
        resolver(token);
      },
      error_callback: e => rechazar(new Error(e?.type || 'permiso cancelado')),
    });
    cliente.requestAccessToken();
  });
}

// Llamada a la API de Calendar con el token.
async function llamar(url, metodo, cuerpo) {
  const t = await pedirPermiso();
  const r = await fetch(url, {
    method: metodo,
    headers: { Authorization: `Bearer ${t}`, 'Content-Type': 'application/json' },
    body: cuerpo ? JSON.stringify(cuerpo) : undefined,
  });
  if (r.status === 401) token = null; // el permiso venció: la próxima vez se pide de nuevo
  return r;
}

// "2026-11-13" → "2026-11-14" (en Calendar, un evento de todo el día termina el día siguiente)
const diaSiguiente = f => {
  const d = new Date(f + 'T12:00');
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
};

// Cómo se ve la entrega en Google Calendar.
function armarEvento(tarea) {
  const partes = (tarea.subtareas || []).map(s => `${s.estado === 'terminada' ? '✓' : '○'} ${s.titulo}`);
  return {
    summary: `Entrega: ${tarea.titulo}`,
    description: [
      `Materia: ${tarea.materia}`,
      partes.length ? `Partes:\n${partes.join('\n')}` : null,
      `Ver en Al día: ${URL_APP}`,
    ].filter(Boolean).join('\n\n'),
    start: { date: tarea.fechaEntrega },
    end: { date: diaSiguiente(tarea.fechaEntrega) },
    colorId: '4', // rosa, como la app
    // Avisos pensados para quien pierde la noción del tiempo:
    // en un evento de todo el día se cuentan desde las 0 h de ese día.
    // 600 min antes = el día anterior a las 14 h · 3480 min antes = dos días antes a las 14 h
    reminders: { useDefault: false, overrides: [{ method: 'popup', minutes: 3480 }, { method: 'popup', minutes: 600 }] },
  };
}

// Crea el evento, o lo actualiza si ya lo habíamos creado antes (así no se duplica).
// Devuelve el id del evento, que se guarda en la entrega.
export async function guardarEnCalendar(tarea, idAnterior) {
  if (!calendarConfigurado) throw new Error('Falta VITE_GOOGLE_CLIENT_ID');
  const evento = armarEvento(tarea);

  if (idAnterior) {
    const r = await llamar(`${API}/${idAnterior}`, 'PATCH', evento);
    if (r.ok) return idAnterior;
    // Si lo borraron desde Google Calendar (404/410), lo creamos de nuevo.
    if (r.status !== 404 && r.status !== 410) throw new Error(`Calendar respondió ${r.status}`);
  }

  const r = await llamar(API, 'POST', evento);
  if (!r.ok) throw new Error(`Calendar respondió ${r.status}`);
  const creado = await r.json();
  return creado.id;
}

// Saca el evento del calendario (por ejemplo, al eliminar la entrega).
export async function quitarDeCalendar(idEvento) {
  const r = await llamar(`${API}/${idEvento}`, 'DELETE');
  if (!r.ok && r.status !== 404 && r.status !== 410) throw new Error(`Calendar respondió ${r.status}`);
}
