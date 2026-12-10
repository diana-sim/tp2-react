// Importar materias con IA (v5).
// La persona sube el plan de estudios (PDF) o una captura, y Gemini devuelve la lista de materias.
//
// Usamos Firebase AI Logic: la app le habla a Gemini a través de Firebase, así que
// NO hay ninguna clave secreta en el frontend (la clave de Gemini queda del lado de Google).
// Para que nadie más use ese acceso desde otra web, Firebase exige App Check
// (ver src/firebase.js): cada pedido viaja con un token que prueba que viene de nuestra app.
import { app } from '../firebase.js';
import { unirMaterias } from '../lib/materias.js';

const MODELO = import.meta.env.VITE_GEMINI_MODEL || 'gemini-4-hydrogen';
export const TIPOS_ACEPTADOS = ['application/pdf', 'image/png', 'image/jpeg', 'image/webp'];
// El pedido entero no puede pasar los 20 MB, y en base64 el archivo pesa ~33% más.
const MAX_MB = 14;

// Sin App Check configurado, Firebase rechaza los pedidos: mejor ni mostrar el botón activo.
export const iaConfigurada = Boolean(import.meta.env.VITE_RECAPTCHA_SITE_KEY);

// Error con un mensaje pensado para mostrarle a la persona.
export class ErrorMaterias extends Error {}

const INSTRUCCIONES = `Este archivo es el plan de estudios o el programa de una carrera universitaria.
Extraé la lista de materias (asignaturas).
Reglas:
- Solo nombres de materias. Nada de códigos, cargas horarias, correlatividades, títulos de sección ni datos de la universidad.
- Escribí cada nombre con mayúscula inicial normal (no todo en mayúsculas), respetando números romanos (I, II, III).
- Si figura el año o el cuatrimestre de la materia, completalos. Si no figura, omitilos.
- No inventes materias. Si no encontrás ninguna, devolvé la lista vacía.`;

// File → base64 (sin el prefijo "data:...;base64,")
const aBase64 = archivo => new Promise((resolver, rechazar) => {
  const lector = new FileReader();
  lector.onload = () => resolver(String(lector.result).split(',')[1]);
  lector.onerror = () => rechazar(new ErrorMaterias('No se pudo leer el archivo.'));
  lector.readAsDataURL(archivo);
});

// Devuelve [{ nombre, anio?, cuatrimestre? }] sin repetidas.
export async function extraerMaterias(archivo) {
  if (!TIPOS_ACEPTADOS.includes(archivo.type)) throw new ErrorMaterias('Subí un PDF o una imagen (PNG, JPG o WebP).');
  if (archivo.size > MAX_MB * 1024 * 1024) throw new ErrorMaterias(`El archivo pesa más de ${MAX_MB} MB. Probá con una captura de la parte de las materias.`);

  // La librería de IA se carga recién acá (import dinámico): quien no usa esta función no la descarga.
  const { getAI, getGenerativeModel, GoogleAIBackend, Schema } = await import('firebase/ai');
  const ai = getAI(app, { backend: new GoogleAIBackend() });

  // Le pedimos la respuesta en JSON con esta forma exacta (salida estructurada),
  // así no hay que adivinar cómo viene el texto.
  const esquema = Schema.object({
    properties: {
      materias: Schema.array({
        items: Schema.object({
          properties: { nombre: Schema.string(), anio: Schema.integer(), cuatrimestre: Schema.string() },
          optionalProperties: ['anio', 'cuatrimestre'],
        }),
      }),
    },
  });
  const modelo = getGenerativeModel(ai, {
    model: MODELO,
    generationConfig: { responseMimeType: 'application/json', responseSchema: esquema },
  });

  let respuesta;
  try {
    const parte = { inlineData: { data: await aBase64(archivo), mimeType: archivo.type } };
    respuesta = await modelo.generateContent([INSTRUCCIONES, parte]);
  } catch (e) {
    console.warn('Error de Firebase AI Logic', e);
    if (/app.?check|attestation|appcheck/i.test(String(e?.message))) throw new ErrorMaterias('La IA no está habilitada para esta app todavía (falta configurar App Check).');
    if (/quota|429|exhausted/i.test(String(e?.message))) throw new ErrorMaterias('Se alcanzó el límite gratuito de la IA por ahora. Probá más tarde.');
    throw new ErrorMaterias('No se pudo leer el plan con la IA. Revisá tu conexión y probá de nuevo.');
  }

  let lista = [];
  try { lista = JSON.parse(respuesta.response.text()).materias || []; } catch { throw new ErrorMaterias('La IA respondió algo que no se pudo entender. Probá de nuevo.'); }

  // Limpiamos: sin vacías ni repetidas, conservando año y cuatrimestre de la primera aparición.
  const nombres = unirMaterias(lista.map(m => m.nombre));
  return nombres.map(n => lista.find(m => (m.nombre || '').trim().replace(/\s+/g, ' ') === n) || { nombre: n });
}
