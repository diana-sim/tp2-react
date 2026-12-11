# Historial de versiones

Registro de los cambios de cada versión publicada de **Al día**.

## v7 — Buscador

### Solicitudes en vivo
- Las solicitudes de compañeros y de entregas compartidas llegan sin recargar la página: `onSnapshot` de Firestore escucha los cambios (`escucharContactos` en `services/contactos.js`, `escucharInvitaciones` en `services/tareas.js`), dentro de un `useEffect` en `App.jsx` que deja de escuchar al salir.

### Login animado
- A la izquierda del login, una **vitrina** que se va turnando sola (cada 4,5 s, se pausa con el mouse encima) entre 4 escenas animadas: cargar entregas, desarmarlas en partes, el aviso de riesgo y el trabajo en grupo. Los puntitos muestran cuánto falta para la siguiente y sirven para saltar.
- El texto y el formulario entran con una animación suave. En el celular queda sólo el texto que va cambiando, para que el formulario esté cerca. Respeta `prefers-reduced-motion`.

### Onboarding por pasos
- La bienvenida ahora es un paso a paso (`Onboarding.jsx`, reemplaza a `Bienvenida.jsx`): hola con Posti → nombre → carrera y universidad → materias (a mano o con IA desde el plan de estudios) → horas por día → vista favorita → cómo se usa.
- Animaciones en CSS puro (`@keyframes`): una entrega que viaja por el tablero, mini previews de cada vista, un semáforo que cambia según tus horas y tres mini tutoriales. Respetan `prefers-reduced-motion`.
- Todo se guarda junto al final; "Saltar" deja los valores por defecto.
- Ajustes → Estudio: nuevo campo **Carrera**. Ajustes → Ayuda: **Ver la bienvenida de nuevo**.

- **Buscador de entregas, materias y compañeros:** botón *Buscar* arriba en la barra lateral, o
  Cmd + K (Ctrl + K en Windows) desde cualquier pantalla. Muestra los resultados agrupados, resalta
  lo que coincide, no importan las mayúsculas ni las tildes ("diseno" encuentra "Diseño") y se puede
  buscar con varias palabras ("tp frontend"). Con las flechas te movés y con Enter abrís:
  - una **entrega** abre su detalle;
  - una **materia** lleva a *Mis entregas* filtrada por esa materia;
  - un **compañero** lleva a *Compañeros*.
- **Buscador de Mis entregas:** mientras buscás, busca en todas (activas y terminadas) y avisa
  cuántas encontró. En el Calendario aparecen botones con los meses donde hay resultados, para saltar
  ahí.
- El botón *Nueva entrega* se ve igual en todas las pantallas.
- **Textos que se cortaban antes de tiempo:** en Mi cuenta y la zona de peligro, las listas y avisos
  ocupaban solo 440 px; ahora solo los campos y botones tienen ese ancho. Las casillas usan el rosa
  de la app.
- **Cortes de línea más prolijos:** los textos centrados (estados vacíos, títulos) se reparten en
  líneas parejas (`text-wrap: balance`) y en los párrafos no queda una palabra sola en la última
  línea (`text-wrap: pretty`).
- **Calendario con semanas completas:** se ven también los días del mes anterior y del siguiente
  que completan la primera y la última semana, más clarito (con sus entregas y feriados).
- **Métodos de array:** toda la lógica está en `src/lib/buscar.js`, en funciones puras comentadas
  que usan `filter`, `map`, `sort`, `slice`, `find`, `some`, `every`, `includes`, `reduce`,
  `forEach` e `indexOf`.

## v6 — Rediseño de la interfaz (barra lateral, Notificaciones, Ajustes y Ayuda)

- **Barra lateral nueva:** tarjeta flotante. De arriba a abajo: logo, Notificaciones, una línea, las
  cuatro páginas (Hoy, Mis entregas, Mi ritmo, Compañeros), Posti con *Nueva entrega*, el selector de
  tema y tu perfil. El botón redondo del borde la achica a solo íconos. En el celular pasa a ser una
  barra arriba con las páginas, la campanita y tu foto.
- **Menú del perfil:** tocar tu perfil abre un menú con tu nombre y *Ajustes* (los dos llevan a
  Ajustes), *Ayuda* y *Cerrar sesión*. Se cierra tocando afuera o con Escape.
- **Tema en la barra:** píldora con sol (claro), luna (oscuro) y pantalla (automático: sigue a la compu
  o al celular). Colapsada queda vertical.
- **Notificaciones:** juntan en un solo lugar las solicitudes para sumarte a entregas compartidas y
  las de compañeros. La campanita tiene un punto naranja cuando hay algo pendiente. Antes las
  solicitudes de entregas aparecían arriba de cada pantalla.
- **Ajustes** (reemplaza al menú del perfil): lista compacta con *Mi cuenta*, *Estudio*, *Apariencia* y
  *Ayuda*. *Mi cuenta* se edita ahí mismo (foto, nombre, cambiar email, cambiar contraseña o pedir
  el mail para restablecerla), sin pop-up. Debajo hay una **zona de peligro** (como la de GitHub) con dos acciones:
  - *Resetear cuenta*: empezás de cero (se van tus entregas, materias y equipos) sin perder
    la cuenta, tu nombre, tu foto ni tus compañeros.
  - *Borrar cuenta*.
  - Cambiar el email o la contraseña, resetear y borrar la cuenta piden la contraseña actual
    (`reauthenticateWithCredential`), porque Firebase exige un login reciente para esas operaciones.
  - El email nuevo se confirma con un link (`verifyBeforeUpdateEmail`): no cambia hasta que lo tocás.
  - Borrar la cuenta elimina las entregas que creaste, te saca de las compartidas, rechaza tus
    invitaciones, borra tus compañeros, tus preferencias y tu ficha, y al final el usuario (`deleteUser`).
- **Rediseño visual:**
  - Grilla común: el contenido arranca siempre a 40 px de la barra lateral (hasta 1400 px de ancho),
    todos los bloques se separan 20 px y las tarjetas de una misma fila tienen la misma altura.
    *Hoy* usa una grilla de 2 columnas; Ajustes y Ayuda, 2 columnas iguales.
  - Jerarquía de texto más marcada: títulos grandes en *Outfit*, cuerpo en *Inter*
    (las dos de Google Fonts).
  - Grises neutros en vez de cálidos; tarjetas blancas sin borde y más redondeadas; botones píldora;
    lo activo (menú, pestañas, tema) en negro.
  - Fondo más claro y cada sección de *Hoy* agrupada en una caja gris apenas más oscura, para que
    se lea junta. Las entregas urgentes son tarjetas del color de su urgencia y *Cómo vas* son cuatro
    números con el color de cada columna del tablero, que llevan al tablero.
- **Menos colores (se saca el color por materia de la v5.1):** las materias se ven siempre en gris.
  El color queda para dos cosas: la urgencia de una entrega (rojo = vencida o en riesgo, ámbar =
  justo o vence pronto, verde = con tiempo) y la columna del tablero. Así no hay tres códigos de
  color mezclados. Se borró `src/lib/colores.js` y la paleta de Mis materias.
- **Mi ritmo rediseñado:** más visual y con consejos para usar el dato.
  - Un medidor muestra dónde estás entre "te sobra tiempo" y "te falta tiempo".
  - Consejo claro: si subestimás, "sumale un X% de tiempo"; si sobrestimás, "podés calcular un X%
    menos"; con un ejemplo (si pensás 4 h → reservá…).
  - *Cómo venís calculando*: gráfico de tendencia (SVG) con cuánto le erraste a cada entrega en orden
    de fecha, y una frase que dice si vas mejorando (compara la primera mitad con la segunda).
  - *Por materia*: barras que salen del centro (a la izquierda te lleva menos, a la derecha más) y en
    cuál le errás más.
- **Horas por día con stepper:** en Ajustes y en Mi ritmo, botones − / + y el número se puede
  escribir (de 1 a 24 horas). Antes eran opciones fijas (1 a 8).
- **Cargar plan de estudios desde Ajustes:** al lado de *Editar materias* hay un botón para subir el
  plan (PDF o captura); se abre Mis materias y la IA lo lee enseguida.
- **Posti en WebP:** las 4 poses pasaron de PNG a WebP (más livianas, con transparencia). Se probó
  sumar más poses desde otra hoja de dibujos, pero el estilo (manos, pies, proporciones) no
  coincidía con el de los originales, así que quedaron solo las 4.
- **Login rediseñado y entrar con Google:** toda la pantalla tiene un fondo de círculos de color
  desenfocados que se mueven despacio (quieto si la compu tiene activado "reducir movimiento"), y el
  formulario flota encima. A la izquierda se cuenta qué es Al día: frase, tres entregas de muestra
  pintadas por urgencia, Posti y tres puntos clave (en el celular queda arriba, más corta). A la
  derecha, una tarjeta con el logo, campos rellenos, botón para
  ver u ocultar la contraseña, *¿Olvidaste tu contraseña?* (manda el mail para elegir otra) y, abajo,
  *Continuar con Google* (`GoogleAuthProvider` + `signInWithPopup`). La primera vez se usa el nombre
  de la cuenta de Google. Para quien entra con Google, Ajustes no muestra cambiar email ni contraseña,
  y resetear o borrar la cuenta se confirma con la ventanita de Google (`reauthenticateWithPopup`).
  Hay que activar Google en Firebase → Authentication → Sign-in method.
- **Ayuda:** preguntas frecuentes por tema (entregas, compartir, integraciones, tu cuenta), con
  `<details>` nativos: se abren y cierran sin JavaScript.
- **Reglas de Firestore:** cada persona puede borrar su propia ficha en `usuarios`. Hay que publicarlas.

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
