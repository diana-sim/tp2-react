# Al día · ¿Estás al día?

TP2 · Desarrollo Frontend II · UADE

Organizador de entregas para **estudiantes universitarios**, pensado especialmente para quienes
tienen *time blindness* (por ejemplo, con TDAH) y necesitan **ver** sus tareas para organizarse.

Funciona como un gestor de proyectos de la facu: cargás tus entregas con su materia y fecha,
las desarmás en partes y las mirás de la forma que te resulte más cómoda.

**Secciones:**
- **Hoy:** por dónde empezar, qué vence en las próximas 2 semanas y cómo vienen tus entregas.
- **Mis entregas:** las mismas entregas en tres vistas a elección: **Lista** (por urgencia),
  **Tablero** (kanban por estado) y **Calendario** (por fecha). La vista favorita se recuerda.
- **Detalle** (panel lateral): estado, avance, partes, notas y links de cada entrega.
- **Mi ritmo** (extra): si cargás cuánto tiempo creés que te lleva cada entrega y cuánto te llevó,
  la app aprende cómo estimás ("subestimás tus tareas en un 30%") y te avisa si no llegás.

- **Entregas compartidas:** una entrega puede tener varias personas. Se invita a alguien por su
  email, esa persona recibe una **solicitud** y decide si se suma. Una vez adentro, todos ven los
  mismos cambios y cada parte puede tener un responsable. Las compartidas llevan un ícono de personitas.

- **APIs externas (v4):** los **feriados de Argentina** se marcan en el calendario, en Hoy y en el
  detalle, y cada entrega se puede **agregar a Google Calendar** con avisos antes de la fecha.

Cada persona entra con su email y contraseña. Sus datos se guardan en Cloud Firestore
y la acompañan en cualquier compu o celular.

## Tecnologías

- React + Vite
- Firebase (Authentication con email + Cloud Firestore)
- Vercel (publicación)
- API de feriados de [ArgentinaDatos](https://argentinadatos.com/docs/) (sin clave)
- Google Calendar API + Google Identity Services (OAuth en el navegador)

## Cómo ejecutarlo

1. Clonar el repositorio e instalar dependencias:
   ```bash
   npm install
   ```
2. Copiar `.env.example` como `.env` y completar con los datos de la app web de Firebase
   (Configuración del proyecto → General → Tus apps).
3. En la consola de Firebase:
   - Authentication → Método de acceso → activar **Correo electrónico/contraseña**.
   - Crear Cloud Firestore (edición Standard, región southamerica-east1).
   - Publicar las reglas del archivo `firestore.rules`.
4. Levantar el proyecto:
   ```bash
   npm run dev
   ```

## Dónde está cada cosa

- `src/firebase.js`: conexión con Firebase (lee las variables del `.env`)
- `src/services/cuenta.js` (v6): cambiar email y contraseña, mail para restablecerla y borrar la cuenta
- `src/services/auth.js`: login, signup y logout (v6: también entrar con Google y "¿Olvidaste tu contraseña?")
  (`signInWithEmailAndPassword`, `createUserWithEmailAndPassword`, `signOut`)
- `src/services/tareas.js`: **todas** las operaciones con Firestore sobre entregas
  (`getDocs`, `getDoc`, `addDoc`, `updateDoc`, `setDoc`, `deleteDoc`,
  `arrayUnion`, `arrayRemove`, `writeBatch`)
- `src/services/feriados.js`: lee los feriados de un año (`fetch` a la API de ArgentinaDatos)
- `src/services/googleCalendar.js`: pide permiso con Google y crea o actualiza el evento de la entrega
- `src/services/materiasIA.js`: lee el plan de estudios con Gemini (Firebase AI Logic) y devuelve las materias
- `src/lib/materias.js`: unir, comparar y sugerir materias (sin repetidas, ignora tildes y mayúsculas)
- `src/services/usuarios.js`: directorio de personas, para poder invitar por email
- `src/components/Compartir.jsx`: invitar personas (solicitud), cancelar invitaciones y quitar miembros
- `src/lib/personas.js`: cómo se muestra cada persona (nombre, iniciales)
- `src/App.jsx`: estado principal y navegación entre secciones
- `src/views/`: las secciones (Hoy, Mis entregas, Mi ritmo, Compañeros, Notificaciones, Ajustes, Ayuda)
- `src/components/`: piezas reutilizables (panel de detalle, tablero, calendario, formularios…)
- `src/lib/calculos.js`: progreso, ritmo y situación de cada entrega (se calculan, no se guardan)
- `src/lib/formato.js`: cómo se muestran horas, fechas y "días de estudio"
- `firestore.rules`: reglas de seguridad de la base

## Estructura de datos

```
tareas/{id}
{
  titulo, materia, fechaEntrega, estado, creada,
  horasEstimadas,            // si no tiene partes
  horasReales,               // se carga al terminarla
  notas,
  subtareas: [{ id, titulo, horas, estado, asignadoA }],   // asignadoA = uid o null
  links: [{ id, etiqueta, url }],
  eventosGoogle: { uid: idDelEvento },       // v4: su evento en el Google Calendar de cada persona

  propietario: uid,                          // quien la creó: la puede eliminar
  miembros: [uid, ...],                      // quiénes acceden: lo que miran las reglas
  miembrosInfo: { uid: { email, nombre } }   // para mostrar quién es quién sin otra consulta
}

usuarios/{uid}
{ email, nombre, foto? }                    // foto: data URL de ~10 KB (v5.1)                            // directorio: sirve para invitar por email

usuarios/{uid}/config/preferencias
{ vistaPreferida, horasPorDia, nombre, menuColapsado, migradoV3, materias, coloresMaterias, tema }
```

### Por qué las entregas no están dentro de cada usuario

Hasta la v2 vivían en `usuarios/{uid}/tareas/{id}` y las reglas decían "solo el dueño de
esta carpeta entra". Era imposible compartirlas: nadie más podía siquiera leer ahí.

En la v3 la entrega pasó a una colección propia y lleva su lista de `miembros`. La regla
cambió a "entra quien esté en la lista". Las entregas creadas antes se copian solas al
formato nuevo la primera vez que la persona entra (`migrarTareasViejas` en
`src/services/tareas.js`); las originales quedan como respaldo y la marca `migradoV3`
evita que se dupliquen.

### Solicitudes para sumarse (v3.1)

Invitar ya no suma a la persona directamente. La entrega guarda dos listas:
`miembros` (los que ya están) e `invitados` (los que tienen una solicitud pendiente).
Quien está en `invitados` puede leer la entrega para ver de qué se trata, pero no le aparece
en sus listas hasta que acepta. Al aceptar, en una sola escritura sale de `invitados` y entra
a `miembros`. Las reglas de Firestore lo hacen cumplir: un miembro no puede agregar miembros
a mano, y la persona invitada solo puede sumarse o sacarse a sí misma.

### Una aclaración sobre el directorio de usuarios

Para invitar a alguien hay que poder encontrarlo, así que `usuarios/{uid}` se puede leer
desde cualquier cuenta con sesión iniciada. Por eso ese documento guarda solo el email y
el nombre, y nada más. Resolverlo de forma más cerrada (que el email no sea consultable)
pide Cloud Functions, que necesita el plan de pago de Firebase.

### Consultas e índices

La lista se trae con `where('miembros', 'array-contains', uid)` y se ordena por fecha en el
navegador. Combinar ese filtro con un `orderBy` obligaría a crear un índice compuesto a
mano en la consola de Firebase; para una lista de este tamaño no vale la pena.

## APIs externas (v4)

### Feriados de Argentina

`src/services/feriados.js` hace un `fetch` a `https://api.argentinadatos.com/v1/feriados/{año}`.
Es pública: no lleva clave ni configuración. La app pide este año y el siguiente al abrirse.
Si la API no responde, se muestra un aviso en la consola y la app sigue funcionando sin feriados.

### Google Calendar

El evento se crea en el calendario de la persona que toca el botón, con su permiso.
No hay claves secretas: se usa un **ID de cliente OAuth**, que es público.

Configuración (una sola vez), en [Google Cloud Console](https://console.cloud.google.com/)
con el **mismo proyecto de Firebase** seleccionado:

1. **APIs y servicios → Biblioteca:** buscar *Google Calendar API* y **Habilitar**.
2. **Pantalla de consentimiento de OAuth** (Google Auth Platform): tipo **Externo**, nombre *Al día*,
   email de soporte. En **Público / Usuarios de prueba**, agregar las cuentas de Google que van a probar
   (mientras la app esté "en prueba", solo esas cuentas pueden darle permiso).
3. **Credenciales → Crear credenciales → ID de cliente de OAuth**, tipo **Aplicación web**.
   En *Orígenes autorizados de JavaScript* agregar:
   - `http://localhost:5173`
   - `https://tp2-react-tarrago-sim.vercel.app`
4. Copiar el ID de cliente (termina en `.apps.googleusercontent.com`) en `VITE_GOOGLE_CLIENT_ID`:
   en el `.env` local y en Vercel → *Settings → Environment Variables*. Después, redeploy.

Si `VITE_GOOGLE_CLIENT_ID` está vacío, los botones de Google Calendar no aparecen.

## Importar materias con IA (v5)

Desde el perfil → *Mis materias* → *Subir PDF o captura*. La app manda el archivo a Gemini
a través de **Firebase AI Logic** y recibe un JSON con las materias (salida estructurada con esquema).
No hay ninguna clave de IA en el código: Firebase hace de intermediario. Para que solo esta app
pueda usarlo, Firebase AI Logic exige **App Check**.

Configuración (una sola vez):

1. **Firebase Console → AI Services → AI Logic → Get started** y elegir **Gemini Developer API**.
2. **Clave de reCAPTCHA v3:** en <https://www.google.com/recaptcha/admin> crear un sitio tipo
   *reCAPTCHA v3* con los dominios `tp2-react-tarrago-sim.vercel.app` y `localhost`.
   Da dos claves: la de **sitio** (pública) y la **secreta**.
3. **Firebase Console → App Check → Apps:** registrar la app web con el proveedor **reCAPTCHA**
   y pegar la clave **secreta**.
4. La clave de **sitio** va en `VITE_RECAPTCHA_SITE_KEY`: en el `.env` y en Vercel. Después, redeploy.
5. **En local** (`npm run dev`): la primera vez, la consola del navegador muestra un *App Check debug token*.
   Registrarlo en **App Check → Apps → ⋮ → Administrar tokens de depuración**.

Si `VITE_RECAPTCHA_SITE_KEY` está vacío, el botón de importar aparece desactivado; cargar materias a mano funciona igual.
El modelo se puede cambiar con `VITE_GEMINI_MODEL` (por defecto `gemini-4-hydrogen`).

## v5.1: tema, colores, fotos y compañeros

```
contactos/{uidA_uidB}                      // id con los dos uid ordenados: uno solo por par de personas
{ miembros: [de, para], de, para, info: { uid: { email, nombre } }, estado: 'pendiente' | 'aceptada', creada }
```

- `src/services/contactos.js`: leer, enviar (si la otra persona ya te había mandado una, se acepta), aceptar y borrar.
- `src/views/VistaCompaneros.jsx`: la sección Compañeros.
- `src/components/Avatar.jsx`: foto o iniciales. `src/components/TagMateria.jsx`: etiqueta de la materia (en gris desde la v6).
- `src/lib/contexto.js`: contexto de React con `fotoDe` y `equipos` (en la v5.1 también `colorMateria`, que se sacó en la v6).
- `src/lib/imagen.js`: recorta y achica la foto con `<canvas>`.
- **Después de mergear, publicar `firestore.rules` en Firebase Console** (colección `contactos` y tope de la foto).

## v6: rediseño de la interfaz

- `src/components/Sidebar.jsx`: barra lateral: notificaciones y páginas arriba; nueva entrega, tema y perfil abajo. El perfil abre un menú (Ajustes, Ayuda, Cerrar sesión). Colapsable a íconos.
- `src/views/VistaNotificaciones.jsx`: solicitudes de entregas y de compañeros juntas.
- `src/components/MiCuenta.jsx`: las filas de Mi cuenta en Ajustes (foto, nombre, email, contraseña).
- `src/views/VistaAjustes.jsx`: Mi cuenta (con zona de peligro: resetear y borrar), Estudio, Apariencia y Ayuda.
- `src/views/VistaAyuda.jsx`: preguntas frecuentes.
- `src/components/StepperHoras.jsx`: horas por día con − / + (1 a 24).
- `src/services/cuenta.js`: `reauthenticateWithCredential`, `updatePassword`, `verifyBeforeUpdateEmail`,
  `sendPasswordResetEmail` y `deleteUser`, más la limpieza de los datos de Firestore antes de borrar.
- **Después de mergear, publicar `firestore.rules`** (borrar la propia ficha en `usuarios`).

## v7: buscador

- `src/lib/buscar.js`: la lógica del buscador, en funciones puras (reciben arrays y devuelven arrays nuevos).
- `src/components/Buscador.jsx`: la ventana del buscador (Cmd/Ctrl + K), con teclado y resultados agrupados.

| Método | Dónde se usa en `buscar.js` |
|---|---|
| `filter` | quedarse con las entregas, materias y compañeros que coinciden |
| `map` | armar el objeto de cada resultado (título, detalle, tipo) |
| `sort` | ordenar: primero lo que empieza con lo buscado, después por fecha |
| `slice` | mostrar solo los primeros resultados de cada grupo |
| `find` | encontrar el uid de la otra persona en un contacto |
| `some` | ¿alguno de los campos (título, materia) contiene la palabra? |
| `every` | ¿están todas las palabras buscadas? ("tp frontend") |
| `includes` | ¿este texto contiene esta palabra? |
| `reduce` | contar cuántas entregas tiene cada materia, y el total de resultados |
| `forEach` | juntar los grupos en una sola lista para moverse con las flechas |
| `indexOf` | saber dónde aparece lo buscado para resaltarlo |

### v7: onboarding
La primera vez que entrás, `Onboarding.jsx` te guía en 7 pasos (nombre, carrera, materias, horas, vista y un mini tutorial). Usa un solo estado `paso` y un array `PASOS`; cada paso se muestra con `&&` según `PASOS[paso]`. Las animaciones son `@keyframes` en `index.css` (sección "v7 · Onboarding").

