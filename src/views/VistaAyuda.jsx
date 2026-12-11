// Ayuda (v6): preguntas frecuentes, agrupadas por tema. Cada pregunta es un <details>:
// se abre y se cierra sin JavaScript, y funciona con teclado y lectores de pantalla.
import Mascota from '../components/Mascota.jsx';
const FAQ = [
  {
    tema: 'Entregas',
    preguntas: [
      ['¿Qué significan "Con tiempo", "Justo" y "En riesgo"?', 'Si cargaste cuánto te lleva una entrega, la app compara las horas que te faltan (ajustadas por tu ritmo) con las horas de estudio que tenés hasta la fecha. "En riesgo": no llegás. "Justo": te sobra menos de 2 días de estudio. "Con tiempo": te sobra más. Sin estimación, se guía solo por la fecha: "Vence pronto", "Esta semana" o "Más adelante".'],
      ['¿Qué es un "día de estudio"?', 'Las horas por día que le podés dedicar a la facu (3 por defecto). Se cambia en Ajustes → Estudio.'],
      ['¿Para qué sirven las partes?', 'Para desarmar una entrega en pasos chicos. El avance se calcula con las partes hechas y, si tienen horas, pesan según sus horas.'],
      ['¿Cómo funciona Mi ritmo?', 'Cuando terminás una entrega, cargás cuánto te llevó en realidad. Con 3 entregas cerradas, la app calcula si subestimás o sobrestimás y corrige las estimaciones nuevas.'],
    ],
  },
  {
    tema: 'Compartir',
    preguntas: [
      ['¿Cómo comparto una entrega?', 'Desde el detalle de la entrega, en "Compartida con", o al crearla. A la otra persona le llega una solicitud en Notificaciones y recién al aceptar ve la entrega.'],
      ['¿Qué son los compañeros?', 'Tus contactos en la app. Se agregan con solicitud desde Compañeros, y después aparecen sugeridos al invitar a una entrega.'],
      ['¿Y los equipos?', 'Grupos de compañeros con nombre (por ejemplo, tu grupo de TP). Al crear o compartir una entrega elegís "Invitar a un equipo…" y se manda la solicitud a todos. Los equipos los ves solo vos.'],
      ['¿Quién puede borrar una entrega compartida?', 'Solo quien la creó. Los demás pueden editarla o salirse.'],
    ],
  },
  {
    tema: 'Integraciones',
    preguntas: [
      ['¿Cómo agrego una entrega a Google Calendar?', 'En el detalle, "Agregar a Google Calendar". La primera vez Google te pide permiso. Si volvés a tocarlo, actualiza el mismo evento en vez de duplicarlo.'],
      ['¿De dónde salen los feriados?', 'De la API pública ArgentinaDatos. Se marcan en el Calendario, en Hoy y en el detalle de cada entrega.'],
      ['¿Cómo importo mis materias con IA?', 'Ajustes → Mis materias → "Subir PDF o captura" del plan de estudios. La IA arma la lista y vos elegís cuáles agregar. Revisala: puede equivocarse con algún nombre.'],
    ],
  },
  {
    tema: 'Tu cuenta',
    preguntas: [
      ['¿Puedo entrar con Google?', 'Sí: en la pantalla de ingreso tocá "Continuar con Google" y elegí tu cuenta. Si ya tenías una cuenta con ese mismo email, entrás a esa.'],
      ['¿Cómo cambio mi email o mi contraseña?', 'En Ajustes → Mi cuenta. Para cambiar el email te mandamos un link al email nuevo, y el cambio se hace cuando lo tocás. Si entrás con Google, el email y la contraseña se manejan desde tu cuenta de Google.'],
      ['Me olvidé la contraseña', 'En la pantalla de ingreso, escribí tu email y tocá "¿Olvidaste tu contraseña?". Te llega un link para elegir una nueva.'],
      ['¿Qué pasa si borro mi cuenta?', 'Se eliminan las entregas que creaste (también para quienes las compartían), salís de las que te compartieron y se borran tus compañeros, materias y preferencias. No se puede deshacer.'],
      ['¿Dónde se guardan mis datos?', 'En Firebase (Google): las entregas en Cloud Firestore y la cuenta en Firebase Authentication. Solo las personas de cada entrega pueden verla.'],
    ],
  },
];

export default function VistaAyuda() {
  return (
    <>
      <div className="head"><div><h1>Ayuda</h1><p className="sub">Preguntas frecuentes. Tocá una para ver la respuesta.</p></div></div>
      <div className="faq">
        {FAQ.map(g => (
          <section className="card" key={g.tema}>
            <div className="card-h"><h2>{g.tema}</h2></div>
            {g.preguntas.map(([p, r]) => (
              <details className="faq-item" key={p}>
                <summary>{p}</summary>
                <p>{r}</p>
              </details>
            ))}
          </section>
        ))}
        <div className="faq-pie con-mascota">
          <Mascota pose="pensando" tamano={64} />
          <p className="aviso">¿No encontraste lo que buscabas? El código y la documentación están en <a href="https://github.com/diana-sim/tp2-react" target="_blank" rel="noreferrer">github.com/diana-sim/tp2-react</a>.</p>
        </div>
      </div>
    </>
  );
}
