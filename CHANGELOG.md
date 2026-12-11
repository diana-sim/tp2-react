# Historial de versiones

Registro de los cambios de cada versión publicada de **Al día**.

## v5.1 — Modo oscuro, colores por materia, foto de perfil y compañeros

- **Modo oscuro:** en el perfil → *Tema*: Claro, Oscuro o Auto (sigue a la compu o el celular).
  Se guarda en las preferencias (`tema`) y en el navegador, así el login ya sale en el tema elegido.
  Todos los colores pasaron a variables de CSS; el modo oscuro solo redefine esas variables.
- **Color por materia:** en *Mis materias*, el circulito de cada materia abre una paleta de 8 colores.
  La etiqueta de la materia se ve con ese color en la lista, el tablero, el detalle y las solicitudes.
  Sin elegir, cada materia tiene un color estable que sale de su nombre. Se guarda en
  `coloresMaterias` (los colores son de cada persona, no de la entrega).
- **Foto de perfil:** perfil → *Agregar foto*. Se recorta en cuadrado y se achica a 160 px en el
  navegador (`<canvas>`), y se guarda como texto (~10 KB) en `usuarios/{uid}.foto`. Sin Firebase
  Storage, que pide el plan pago. Se ve en el perfil, las personas de una entrega, los responsables
  de cada parte y los compañeros.
- **Compañeros:** sección nueva, estilo red social. Se agrega por email con solicitud (aceptar o
  rechazar), se ven las enviadas y se puede eliminar a alguien. Cada compañero muestra cuántas entregas
  comparten. Al invitar a una entrega, el email sugiere tus compañeros.
- **Equipos:** en Compañeros se arman grupos con nombre (por ejemplo, tu grupo de TP). Al crear o
  compartir una entrega, *Invitar a un equipo…* manda la solicitud a todos sus integrantes de una.
  Los equipos son tuyos (se guardan en `equipos` de tus preferencias): los demás no ven el equipo.
- **Contenido centrado:** en monitores grandes la app ya no queda pegada a la izquierda.
- **Contexto de React:** `DatosApp` (src/lib/contexto.js) da el color de cada materia y la foto de
  cada persona a cualquier componente, sin pasar props por todos los niveles.
- **Reglas de Firestore:** colección `contactos` y un tope de tamaño para la foto. Hay que publicarlas.

## v5 — Mis materias e importación con IA

- **Mis materias:** lista propia de materias, guardada en las preferencias (`materias: []`).
  Se edita desde el perfil → *Mis materias*. Al crear una entrega con una materia nueva, se suma sola.
- **Elegir en vez de escribir:** en *Nueva entrega*, el campo *Materia* sugiere tus materias
  mientras escribís, y tiene un acceso a *Editar mis materias*.
- **Importar con IA:** subís el plan de estudios (PDF) o una captura, Gemini arma la lista
  (agrupada por año si figura) y vos tildás cuáles agregar. Las que ya tenés aparecen marcadas.
  - Firebase AI Logic con el proveedor Gemini Developer API: la clave de Gemini no está en la app.
  - Salida estructurada (JSON con esquema): `{ materias: [{ nombre, anio?, cuatrimestre? }] }`.
  - App Check con reCAPTCHA v3 para que solo nuestra app pueda usar ese acceso.
  - La librería de IA se carga recién al usarla (import dinámico).

## v4 — APIs externas: feriados y Google Calendar

- **Feriados de Argentina** (API de [ArgentinaDatos](https://argentinadatos.com), pública y sin clave):
  - En el **Calendario** los días feriados se pintan de lila con su nombre, y abajo del mes se listan.
  - En **Hoy**, la agenda de las próximas 2 semanas muestra los feriados junto a las entregas.
  - En el **detalle** de una entrega se avisa si la fecha cae feriado o cuántos feriados hay hasta ese día.
  - Si la API no responde, la app funciona igual, sin marcar feriados.
- **Google Calendar** (API de Google, con permiso de la persona):
  - Botón **Agregar a Google Calendar** en el detalle: crea un evento de todo el día en la fecha de entrega,
    con la materia, las partes y avisos 2 días antes y el día anterior.
  - Botón **Pasar a Google Calendar** en la vista Calendario: agenda todas las entregas activas de una.
  - Si la entrega ya estaba agendada, se **actualiza** el mismo evento en vez de duplicarlo
    (se guarda `eventosGoogle: { uid: idDelEvento }` en la entrega).
  - Al eliminar una entrega, si ya diste permiso en esa sesión, también se borra el evento.

## v3.1 — Solicitudes, responsables e ícono de compartida

- **Compartir con solicitud:** invitar a alguien ya no lo suma directo. Le llega una
  solicitud ("Sofi te invitó a TP2") arriba de todo, en cualquier sección, y elige
  **Aceptar** o **Rechazar**. Hasta que acepta, la entrega no aparece en sus listas.
- **Invitar al crear:** en *Nueva entrega* se pueden sumar emails para invitar desde el principio.
  Antes de crear se verifica que tengan cuenta; si alguno no existe, se avisa y no se crea nada.
- **Invitaciones pendientes:** en "Compartida con" se ven las solicitudes enviadas
  ("esperando respuesta") y se pueden cancelar.
- **Responsable por parte, más visible:** cada parte muestra el circulito con las iniciales de
  quien se encarga, y al crear una parte nueva ya se puede elegir el responsable.
- **Ícono de compartida:** las entregas con más de una persona llevan un ícono de personitas
  al lado del título (lista, tablero, calendario, Hoy y detalle).
- **Reglas de Firestore:** la persona invitada puede leer la entrega y responder su solicitud,
  y nadie puede sumar miembros a mano: solo se entra aceptando.
- **Modo prueba:** "Ejemplos" trae 2 solicitudes ficticias para probar el flujo.

## v3 — Entregas compartidas

Hasta acá la app era personal: cada quien veía solo sus entregas. Ahora una entrega
puede tener varias personas y repartirse el trabajo.

- **Compartir una entrega:** desde el detalle se suma a alguien por su email y los dos
  ven la misma entrega, con los mismos cambios.
- **Responsable por parte:** cada parte de la entrega puede asignarse a una persona,
  para saber quién hace qué.
- **Quién está en la entrega:** avatares con las iniciales en el encabezado del detalle
  y lista de personas con su email.
- **Salir o quitar:** el propietario puede quitar a alguien; cada quien puede salirse de
  una entrega que le compartieron. Al sacar a una persona, sus partes quedan sin asignar.
- **Eliminar:** solo puede eliminar la entrega quien la creó. Los demás la editan, no la borran.
- **Directorio de personas:** al entrar, cada cuenta deja su email y su nombre en
  `usuarios/{uid}`. Hace falta para poder encontrar a quién invitar.
- **Nuevo lugar de los datos:** las entregas pasaron de `usuarios/{uid}/tareas/{id}` a una
  colección propia `tareas/{id}` con una lista de miembros. Era la única forma de que
  dos personas pudieran acceder a la misma entrega.
- **Migración automática:** la primera vez que alguien entra con la v3, sus entregas
  anteriores se copian al formato nuevo. Las originales quedan como respaldo.
- **Reglas de Firestore nuevas:** el permiso ya no es "solo el dueño de la carpeta" sino
  "cualquiera que esté en la lista de miembros de esta entrega".

## v2 — Cuentas, perfil y menú

- **Cuentas con email y contraseña:** pantalla de login y registro
  (`src/components/Login.jsx`, `src/services/auth.js`), con mensajes de error traducidos.
  Antes la identidad era anónima y los datos quedaban atados al navegador; ahora la
  persona entra desde cualquier compu o celular y encuentra sus entregas.
- **Perfil:** menú con el nombre y el email de la cuenta, cambio de nombre y cerrar sesión.
- **Menú lateral colapsable:** se puede achicar a solo íconos para ganar espacio,
  y la preferencia se recuerda en Firestore.

## v1.1 — Posti y modo de prueba

- **Mascota:** Posti, un post-it que acompaña con 4 poses:
  saluda en la bienvenida, piensa en las pantallas vacías y en *Mi ritmo* mientras aprende,
  festeja cuando estás al día o terminás una entrega, y se preocupa (con calma) cuando algo
  está en riesgo o vencido.
- **Hoy:** banner con Posti que resume cómo venís ("¡Estás al día!" o "Una entrega necesita atención").
- **Entregas vencidas:** aviso nuevo en el detalle con qué hacer (cambiar la fecha, hablar con el profe o marcarla como terminada).
- **Mi ritmo:** Posti a la izquierda de la tarjeta principal, centrado y con más aire.
- **Modo de prueba (solo desarrollo):** selector *Dev · datos* para ver la app con tus datos,
  vacía o con 12 entregas de ejemplo con distintos niveles de urgencia. Los datos de prueba
  viven en memoria y no se guardan en Firestore. No aparece en la versión publicada.

## v1 — Primera versión funcional

App en React + Vite conectada a Firebase y publicada en Vercel.

- **Secciones:** Hoy, Mis entregas y Mi ritmo.
- **Mis entregas:** las mismas entregas en tres vistas (Lista por urgencia, Tablero kanban
  por estado y Calendario por fecha), con filtros y buscador compartidos.
- **Detalle en panel lateral:** estado, avance, partes, notas, links y edición de título, materia y fecha.
- **Bienvenida:** presenta la app y deja elegir la vista favorita (se guarda en Firestore).
- **Mi ritmo (extra):** estimado vs. real de cada entrega y cuánto subestimás o sobrestimás.
- **Firestore:** consultar, agregar, modificar y eliminar entregas; preferencias por usuario anónimo.
- **Seguridad y configuración:** reglas de Firestore, `.env.example` y README con instrucciones.
- **Experiencia de uso:** validaciones, estados de carga, avisos de éxito y error, diseño responsive.

## v0 — Prototipo

Prototipo en un solo archivo HTML (`carga 6.html`) usado para definir la idea y el diseño.
Guardaba los datos en el navegador (`localStorage`) y no cumplía los requisitos técnicos del TP.
