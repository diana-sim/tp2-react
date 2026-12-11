import { useEffect, useMemo, useState } from 'react';
import { DatosApp } from './lib/contexto.js';
import {
  leerTareas, crearTarea, actualizarTarea, borrarTarea, leerPreferencias, guardarPreferencias,
  quitarMiembro, migrarTareasViejas, actualizarFichaEnTareas,
  invitarPersona, cancelarInvitacion, leerInvitaciones, escucharInvitaciones, aceptarInvitacion, rechazarInvitacion,
} from './services/tareas.js';
import { registrarUsuario, buscarPorEmail, guardarFoto, leerFichas } from './services/usuarios.js';
import { leerContactos, escucharContactos, enviarSolicitudContacto, aceptarContacto, borrarContacto } from './services/contactos.js';
import VistaCompaneros from './views/VistaCompaneros.jsx';
import VistaNotificaciones from './views/VistaNotificaciones.jsx';
import VistaAjustes from './views/VistaAjustes.jsx';
import VistaAyuda from './views/VistaAyuda.jsx';
import { escucharSesion, salir, esCuentaGoogle } from './services/auth.js';
import Login from './components/Login.jsx';
import { calcularRitmo, HORAS_POR_DIA_DEFECTO } from './lib/calculos.js';
import Sidebar from './components/Sidebar.jsx';
import FormNueva from './components/FormNueva.jsx';
import MisMaterias from './components/MisMaterias.jsx';
import Buscador from './components/Buscador.jsx';
import { unirMaterias, mismaMateria } from './lib/materias.js';
import Onboarding from './components/Onboarding.jsx';
import PanelDetalle from './components/PanelDetalle.jsx';
import VistaHoy from './views/VistaHoy.jsx';
import VistaEntregas from './views/VistaEntregas.jsx';
import VistaRitmo from './views/VistaRitmo.jsx';
import { leerFeriadosDeVariosAnios } from './services/feriados.js';
import { guardarEnCalendar, quitarDeCalendar, tienePermiso, prepararGoogle } from './services/googleCalendar.js';
import { crearDemo, crearInvitacionesDemo, crearContactosDemo, entregaDePrueba } from './data/demo.js';

// Selector de datos de prueba: solo aparece con `npm run dev` (no en Vercel),
// salvo que se active la variable VITE_MODO_DEV=true.
const MOSTRAR_DEV = import.meta.env.DEV || import.meta.env.VITE_MODO_DEV === 'true';

// App es el dueño de los datos y decide qué sección se muestra.
export default function App() {
  // ---------- datos ----------
  const [tareas, setTareas] = useState([]);
  const [invitaciones, setInvitaciones] = useState([]); // solicitudes para sumarme a entregas ajenas (v3.1)
  const [prefs, setPrefs] = useState(null); // { vistaPreferida, horasPorDia }
  const [usuario, setUsuario] = useState(null); // la persona conectada (null = nadie)
  const [feriados, setFeriados] = useState({});  // { '2026-11-23': { nombre, tipo } } · API externa (v4)
  const uid = usuario?.uid;                      // su id: es el nombre de su carpeta en Firestore

  // ---------- interfaz ----------
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [seccion, setSeccion] = useState('hoy');          // 'hoy' | 'entregas' | 'ritmo'
  const [vista, setVista] = useState('lista');            // 'lista' | 'tablero' | 'calendario'
  const [abierta, setAbierta] = useState(null);           // id de la entrega abierta en el panel
  const [creando, setCreando] = useState(false);
  const [bienvenida, setBienvenida] = useState(false);    // primera vez: presentar la app
  const [colapsado, setColapsado] = useState(false);      // menú lateral angosto (solo íconos)
  const [buscando, setBuscando] = useState(false);               // v7: ventana del buscador
  const [filtroMateria, setFiltroMateria] = useState('');          // v7: materia elegida en el buscador
  const [editandoMaterias, setEditandoMaterias] = useState(false); // ventana "Mis materias" (v5)
  const [planInicial, setPlanInicial] = useState(null);             // v6: plan elegido desde Ajustes

  // ---------- modo dev: datos de prueba en memoria (NO se guardan en Firestore) ----------
  const [modo, setModo] = useState('real');               // 'real' | 'vacio' | 'demo'
  const [tareasDemo, setTareasDemo] = useState([]);
  const [invitacionesDemo, setInvitacionesDemo] = useState([]);
  const [contactosDemo, setContactosDemo] = useState([]);
  const [equiposDemo, setEquiposDemo] = useState([]);   // en modo prueba los equipos no se guardan

  // ---------- v5.1: compañeros, fotos y tema ----------
  const [contactos, setContactos] = useState([]);   // relaciones con compañeros (pendientes y aceptadas)
  const [fichas, setFichas] = useState({});         // { uid: { email, nombre, foto } } para mostrar fotos
  // Tema: se lee del navegador al arrancar (así el login ya sale en oscuro) y después de las preferencias.
  const [tema, setTema] = useState(() => { try { return localStorage.getItem('aldia-tema') || 'sistema'; } catch { return 'sistema'; } });
  const enPrueba = modo !== 'real';
  const lista = enPrueba ? tareasDemo : tareas;            // las entregas que se muestran
  const setLista = enPrueba ? setTareasDemo : setTareas;   // y cómo se modifican
  const solicitudes = enPrueba ? invitacionesDemo : invitaciones;
  const setSolicitudes = enPrueba ? setInvitacionesDemo : setInvitaciones;

  // ---------- sesión: Firebase avisa cuando alguien entra o sale ----------
  useEffect(() => {
    const dejarDeEscuchar = escucharSesion(async u => {
        setUsuario(u);
        if (!u) {
          // Nadie conectado (o acaba de salir): vaciamos todo y se muestra el Login.
          setTareas([]); setInvitaciones([]); setPrefs(null); setAbierta(null); setModo('real');
          setContactos([]); setFichas({});
          setCargando(false);
          return;
        }
        setCargando(true);
        const id = u.uid;
        try {
          let preferencias = await leerPreferencias(id);
          // v6: si entró con Google y todavía no tiene nombre, usamos el de su cuenta de Google.
          if (!preferencias?.nombre && u.displayName) {
            preferencias = { ...preferencias, nombre: u.displayName };
            guardarPreferencias(id, { nombre: u.displayName }).catch(() => {});
          }
          const ficha = { email: u.email, nombre: preferencias?.nombre || '' };

          // Dejamos su email en el directorio para que puedan invitarla a entregas.
          await registrarUsuario(id, u.email, ficha.nombre);

          // Primera vez con la v3: las entregas de antes estaban dentro del usuario.
          // Las copiamos a la colección compartida. Si falla, la app sigue funcionando.
          let migradas = 0;
          if (!preferencias?.migradoV3) {
            try {
              migradas = await migrarTareasViejas(id, ficha);
            } catch {
              setError('No se pudieron pasar tus entregas al formato nuevo. Probá recargar la página.');
            }
          }

          const lista = await leerTareas(id);
          setTareas(lista);

          // Solicitudes pendientes. Si las reglas nuevas de Firestore todavía no se publicaron,
          // esta consulta falla: la app sigue andando, solo que sin solicitudes.
          try {
            setInvitaciones(await leerInvitaciones(id));
          } catch (e) {
            console.warn('No se pudieron leer las solicitudes. ¿Publicaste las reglas de la v3.1?', e);
          }
          // Compañeros (v5.1). Igual que las solicitudes: si las reglas nuevas no están publicadas, la app sigue.
          try {
            setContactos(await leerContactos(id));
          } catch (e) {
            console.warn('No se pudieron leer los compañeros. ¿Publicaste las reglas de la v5.1?', e);
          }
          if (preferencias?.tema) setTema(preferencias.tema);
          setPrefs({ ...preferencias, migradoV3: true });
          setColapsado(!!preferencias?.menuColapsado);
          if (preferencias?.vistaPreferida) setVista(preferencias.vistaPreferida);
          else setBienvenida(true); // nunca eligió vista: es la primera vez
          if (migradas > 0) setAviso(`Listo: ${migradas} ${migradas === 1 ? 'entrega preparada' : 'entregas preparadas'} para compartir`);
        } catch {
          setError('No se pudieron cargar tus entregas. Revisá tu conexión y recargá.');
        } finally {
          setCargando(false);
        }
    });
    return dejarDeEscuchar;
  }, []);

  // ---------- solicitudes en vivo ----------
  // Mientras haya alguien conectado, escuchamos las solicitudes de compañeros y de entregas:
  // si alguien te manda una, aparece sin recargar. Al salir (o cambiar de cuenta), dejamos de escuchar.
  useEffect(() => {
    if (!uid) return;
    const alFallar = que => e => console.warn(`No se pudieron escuchar ${que}. ¿Publicaste las reglas?`, e);
    const dejarContactos = escucharContactos(uid, setContactos, alFallar('los compañeros'));
    const dejarInvitaciones = escucharInvitaciones(uid, setInvitaciones, alFallar('las solicitudes'));
    return () => { dejarContactos(); dejarInvitaciones(); };
  }, [uid]);

  // ---------- feriados (API externa, v4) ----------
  // Traemos este año y el que viene (en diciembre ya importa enero).
  // Si la API no responde, la app funciona igual: simplemente no se marcan los feriados.
  useEffect(() => {
    const anio = new Date().getFullYear();
    leerFeriadosDeVariosAnios([anio, anio + 1])
      .then(setFeriados)
      .catch(e => console.warn('No se pudieron leer los feriados', e));
    prepararGoogle();
  }, []);

  // v7: Cmd + K (Mac) o Ctrl + K (Windows) abre el buscador desde cualquier pantalla
  useEffect(() => {
    const atajo = e => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); setBuscando(b => !b); }
    };
    window.addEventListener('keydown', atajo);
    return () => window.removeEventListener('keydown', atajo);
  }, []);

  // Tema (v5.1): lo aplicamos en <html data-tema="…"> y el CSS hace el resto.
  useEffect(() => {
    document.documentElement.dataset.tema = tema;
    try { localStorage.setItem('aldia-tema', tema); } catch { /* sin almacenamiento: no pasa nada */ }
  }, [tema]);

  useEffect(() => {
    if (!aviso) return;
    const temporizador = setTimeout(() => setAviso(''), 2600);
    return () => clearTimeout(temporizador);
  }, [aviso]);

  // ---------- valores derivados ----------
  const hpd = prefs?.horasPorDia || HORAS_POR_DIA_DEFECTO;   // horas de estudio por día
  const nombre = prefs?.nombre || '';                        // para saludar: "Buenas noches, Diana"
  const perfil = { email: usuario?.email || '', nombre };    // cómo me ven los demás en una entrega compartida
  // En modo prueba las entregas son ficticias y su "dueño" es el usuario demo.
  const uidVista = enPrueba ? 'demo' : uid;
  const contactosVista = enPrueba ? contactosDemo : contactos;
  const setContactosVista = enPrueba ? setContactosDemo : setContactos;
  const companeros = contactosVista.filter(c => c.estado === 'aceptada').map(c => c.info?.[c.miembros.find(m => m !== uidVista)] || {});
  const pendientesRecibidas = contactosVista.filter(c => c.estado === 'pendiente' && c.para === uidVista).length;
  const ritmo = useMemo(() => calcularRitmo(lista), [lista]);
  const tareaAbierta = lista.find(t => t.id === abierta);
  const activas = lista.filter(t => t.estado !== 'terminada').length;

  // Fotos (v5.1): traemos la ficha de cada persona que aparece en pantalla (yo, miembros de mis
  // entregas, compañeros) una sola vez. En modo prueba las personas son ficticias: solo yo.
  const uidsConFoto = enPrueba ? [uid] : [...new Set([uid, ...lista.flatMap(t => t.miembros || []), ...contactos.flatMap(c => c.miembros)])].filter(Boolean);
  const claveUids = uidsConFoto.sort().join(',');
  useEffect(() => {
    const faltan = claveUids.split(',').filter(u => u && !(u in fichas));
    if (!faltan.length) return;
    leerFichas(faltan).then(f => setFichas(prev => ({ ...prev, ...f }))).catch(() => {});
  }, [claveUids]); // eslint-disable-line react-hooks/exhaustive-deps
  const fotoDe = u => fichas[u === 'demo' ? uid : u]?.foto || null;

  // Equipos (v5.1): se guardan como { id, nombre, miembros: [uid] } y se muestran con los datos de cada
  // compañero. Si alguien deja de ser compañero, desaparece del equipo.
  const fichasCompaneros = Object.fromEntries(contactosVista.filter(c => c.estado === 'aceptada').map(c => {
    const otro = c.miembros.find(m => m !== uidVista);
    return [otro, { uid: otro, ...(c.info?.[otro] || {}) }];
  }));
  const equipos = (enPrueba ? equiposDemo : prefs?.equipos || [])
    .map(e => ({ id: e.id, nombre: e.nombre, personas: e.miembros.map(u => fichasCompaneros[u]).filter(Boolean) }))
    .filter(e => e.personas.length);
  // Materias (v5): las guardadas en preferencias + las que ya aparecen en alguna entrega.
  const misMaterias = prefs?.materias || [];
  const materias = unirMaterias(misMaterias, lista.map(t => t.materia));

  // ---------- operaciones (siempre: primero Firestore, después la pantalla) ----------
  // personas = a quiénes invitar desde el formulario (ya verificadas: tienen cuenta).
  // Las invitaciones viajan DENTRO de la entrega nueva: se guarda todo en una sola escritura,
  // así no puede quedar una entrega creada con solicitudes a medio enviar.
  const crear = async (datos, personas = []) => {
    setError('');
    const quienInvita = nombre || usuario.email;
    const conInvitados = personas.length && !enPrueba
      ? {
          ...datos,
          invitados: personas.map(p => p.uid),
          invitadosInfo: Object.fromEntries(personas.map(p => [p.uid, { email: p.email, nombre: p.nombre || '', invitadoPor: quienInvita }])),
        }
      : datos;
    try {
      const nueva = enPrueba ? entregaDePrueba(datos) : await crearTarea(uid, conInvitados, perfil);
      // Si la materia es nueva, la sumamos a "Mis materias" para la próxima vez (en segundo plano).
      if (!enPrueba && !misMaterias.some(m => mismaMateria(m, datos.materia))) guardarPreferencia({ materias: unirMaterias(misMaterias, [datos.materia]) });
      setLista(prev => [...prev, nueva]);
      setCreando(false);
      setAbierta(nueva.id);
      if (enPrueba && personas.length) setAviso('Entrega creada (en modo prueba no se envían solicitudes)');
      else if (personas.length) setAviso(`Entrega creada · ${personas.length === 1 ? 'solicitud enviada' : `${personas.length} solicitudes enviadas`}`);
      else setAviso('Entrega creada');
      return true;
    } catch {
      return false; // el formulario muestra el error
    }
  };

  const actualizar = async (id, cambios, mensaje) => {
    setError('');
    try {
      if (!enPrueba) await actualizarTarea(id, cambios);
      setLista(prev => prev.map(t => (t.id === id ? { ...t, ...cambios } : t)));
      if (mensaje) setAviso(mensaje);
      return true;
    } catch {
      setError('No se pudo guardar el cambio. Probá de nuevo.');
      return false;
    }
  };

  const eliminar = async id => {
    setError('');
    try {
      if (!enPrueba) await borrarTarea(id);
      // Si estaba en su Google Calendar y ya dio permiso en esta sesión, sacamos también el evento.
      const evento = lista.find(t => t.id === id)?.eventosGoogle?.[uid];
      if (!enPrueba && evento && tienePermiso()) quitarDeCalendar(evento).catch(() => {});
      setLista(prev => prev.filter(t => t.id !== id));
      setAbierta(null);
      setAviso('Entrega eliminada');
    } catch {
      setError('No se pudo eliminar la entrega.');
    }
  };

  // ---------- Google Calendar (API externa, v4) ----------
  // El evento va al calendario de QUIEN toca el botón. Como una entrega puede ser compartida,
  // guardamos el id del evento de cada persona: eventosGoogle = { uid: idDelEvento }.
  // Así, si la vuelve a tocar, se actualiza el mismo evento en vez de crear otro.
  const textoErrorGoogle = e =>
    /popup_closed|access_denied|cancel/i.test(e?.message || '')
      ? 'No se conectó con Google: se cerró la ventana o no se dio permiso.'
      : 'No se pudo guardar en Google Calendar. Probá de nuevo.';

  const guardarUnaEnCalendar = async tarea => {
    const id = await guardarEnCalendar(tarea, tarea.eventosGoogle?.[uid]);
    if (id !== tarea.eventosGoogle?.[uid]) {
      await actualizar(tarea.id, { eventosGoogle: { ...(tarea.eventosGoogle || {}), [uid]: id } });
    }
  };

  const pasarACalendar = async tarea => {
    if (enPrueba) { setError('En modo prueba no se conecta con Google: son entregas ficticias.'); return; }
    if (!tarea.fechaEntrega) { setError('Ponele una fecha a la entrega para poder agendarla.'); return; }
    setError('');
    try {
      await guardarUnaEnCalendar(tarea);
      setAviso('Listo: la entrega está en tu Google Calendar');
    } catch (e) {
      setError(textoErrorGoogle(e));
    }
  };

  // Todas las entregas activas con fecha, de una.
  const pasarTodasACalendar = async () => {
    if (enPrueba) { setError('En modo prueba no se conecta con Google: son entregas ficticias.'); return; }
    const pendientes = lista.filter(t => t.estado !== 'terminada' && t.fechaEntrega);
    if (!pendientes.length) { setAviso('No hay entregas activas con fecha para agendar'); return; }
    setError('');
    let hechas = 0;
    try {
      for (const t of pendientes) { await guardarUnaEnCalendar(t); hechas++; }
      setAviso(`Listo: ${hechas} ${hechas === 1 ? 'entrega' : 'entregas'} en tu Google Calendar`);
    } catch (e) {
      setError(hechas ? `Se agendaron ${hechas} de ${pendientes.length}. ${textoErrorGoogle(e)}` : textoErrorGoogle(e));
    }
  };

  // ---------- compartir una entrega (con solicitud, v3.1) ----------
  // Después de tocar la entrega actualizamos el estado local:
  // los cambios que hace la otra persona se ven al recargar.

  // Invitar: la persona queda en "invitados" hasta que responda.
  const invitar = async persona => {
    if (enPrueba) { setError('En modo prueba no se puede compartir: son entregas ficticias.'); return false; }
    const quienInvita = nombre || usuario.email;
    try {
      await invitarPersona(tareaAbierta.id, persona, quienInvita);
      setTareas(prev => prev.map(t => (t.id === tareaAbierta.id
        ? { ...t,
            invitados: [...(t.invitados || []), persona.uid],
            invitadosInfo: { ...t.invitadosInfo, [persona.uid]: { email: persona.email, nombre: persona.nombre || '', invitadoPor: quienInvita } } }
        : t)));
      setAviso('Solicitud enviada');
      return true;
    } catch {
      setError('No se pudo enviar la solicitud. Probá de nuevo.');
      return false;
    }
  };

  const cancelarSolicitud = async quien => {
    if (enPrueba) return false;
    try {
      await cancelarInvitacion(tareaAbierta.id, quien);
      setTareas(prev => prev.map(t => {
        if (t.id !== tareaAbierta.id) return t;
        const info = { ...t.invitadosInfo };
        delete info[quien];
        return { ...t, invitados: t.invitados.filter(i => i !== quien), invitadosInfo: info };
      }));
      setAviso('Solicitud cancelada');
      return true;
    } catch {
      setError('No se pudo cancelar la solicitud. Probá de nuevo.');
      return false;
    }
  };

  // Responder una solicitud que me llegó.
  const aceptar = async tarea => {
    const yo = enPrueba ? 'demo' : uid;
    try {
      if (!enPrueba) await aceptarInvitacion(tarea.id, uid, perfil);
      const info = { ...tarea.invitadosInfo };
      delete info[yo];
      const unida = {
        ...tarea,
        invitados: tarea.invitados.filter(i => i !== yo),
        invitadosInfo: info,
        miembros: [...tarea.miembros, yo],
        miembrosInfo: { ...tarea.miembrosInfo, [yo]: enPrueba ? { nombre: 'Usuario demo', email: 'vos@ejemplo.com' } : perfil },
      };
      setSolicitudes(prev => prev.filter(t => t.id !== tarea.id));
      setLista(prev => [...prev, unida]);
      setAviso(`Te sumaste a "${tarea.titulo}"`);
      return true;
    } catch {
      setError('No se pudo aceptar la solicitud. Probá de nuevo.');
      return false;
    }
  };

  const rechazar = async tarea => {
    try {
      if (!enPrueba) await rechazarInvitacion(tarea.id, uid);
      setSolicitudes(prev => prev.filter(t => t.id !== tarea.id));
      setAviso('Solicitud rechazada');
      return true;
    } catch {
      setError('No se pudo rechazar la solicitud. Probá de nuevo.');
      return false;
    }
  };

  const quitarPersona = async quien => {
    if (enPrueba) return false;
    const tarea = tareaAbierta;
    try {
      await quitarMiembro(tarea, quien);
      if (quien === uid) {
        // Me salí de una entrega que me habían compartido: deja de aparecerme.
        setTareas(prev => prev.filter(t => t.id !== tarea.id));
        setAbierta(null);
        setAviso('Saliste de la entrega');
        return true;
      }
      setTareas(prev => prev.map(t => {
        if (t.id !== tarea.id) return t;
        const info = { ...t.miembrosInfo };
        delete info[quien];
        return {
          ...t,
          miembros: t.miembros.filter(m => m !== quien),
          miembrosInfo: info,
          subtareas: t.subtareas.map(sub => (sub.asignadoA === quien ? { ...sub, asignadoA: null } : sub)),
        };
      }));
      setAviso('Persona quitada de la entrega');
      return true;
    } catch {
      setError('No se pudo quitar a esa persona. Probá de nuevo.');
      return false;
    }
  };

  const mover = (id, estado) => {
    const t = lista.find(x => x.id === id);
    if (!t || t.estado === estado) return;
    const recordatorio = estado === 'terminada' && !t.horasReales ? 'Abrila y contame cuánto te llevó' : null;
    actualizar(id, { estado }, recordatorio);
  };

  // Guarda una preferencia (vista favorita, horas por día) en Firestore.
  const guardarPreferencia = async cambios => {
    try {
      await guardarPreferencias(uid, cambios);
      setPrefs(prev => ({ ...prev, ...cambios }));
      return true;
    } catch {
      setError('No se pudo guardar tu preferencia. Probá de nuevo.');
      return false;
    }
  };

  // La vista cambia al instante; en segundo plano se recuerda como favorita.
  // Colapsar/expandir el menú: cambia al instante y se recuerda en segundo plano.
  const alternarMenu = () => {
    setColapsado(!colapsado);
    guardarPreferencia({ menuColapsado: !colapsado });
  };

  const cambiarVista = v => {
    setVista(v);
    guardarPreferencia({ vistaPreferida: v });
  };

  // Primera vez (v7): el onboarding junta todo lo básico y lo guarda de una.
  const empezar = async ({ nombre: n, carrera, universidad, materias, horasPorDia, vista: v }) => {
    const salioBien = await guardarPreferencia({
      vistaPreferida: v, carrera, universidad, horasPorDia,
      materias, // ya arrancó con las que tenía: si sacó alguna, es a propósito
    });
    if (!salioBien) return false;
    if (n && n !== nombre) await cambiarNombre(n); // también actualiza el directorio y las entregas compartidas
    setVista(v); setBienvenida(false); setSeccion('hoy');
    return true;
  };
  // "Saltar": queda todo por defecto, y se puede volver a ver desde Ajustes → Ayuda
  const saltarBienvenida = () => {
    setBienvenida(false);
    if (!prefs?.vistaPreferida) guardarPreferencia({ vistaPreferida: 'lista' });
  };

  const irA = s => { setAbierta(null); setSeccion(s); setFiltroMateria(''); };

  // v7: qué hacer con lo que se elige en el buscador
  const elegirResultado = r => {
    setBuscando(false);
    if (r.tipo === 'entrega') setAbierta(r.id);
    if (r.tipo === 'companero') irA('companeros');
    if (r.tipo === 'materia') { setAbierta(null); setFiltroMateria(r.titulo); setSeccion('entregas'); }
  };

  const cambiarModo = m => {
    setModo(m);
    setAbierta(null);
    setTareasDemo(m === 'demo' ? crearDemo() : []);
    setInvitacionesDemo(m === 'demo' ? crearInvitacionesDemo() : []);
    setContactosDemo(m === 'demo' ? crearContactosDemo() : []);
    setEquiposDemo([]);
  };
  const verEntregas = v => { if (v) cambiarVista(v); irA('entregas'); };

  // Cambiar el nombre: se guarda en las preferencias, en el directorio y en las entregas que comparte.
  const cambiarNombre = async n => {
    const salioBien = await guardarPreferencia({ nombre: n });
    if (salioBien && !enPrueba) {
      try {
        await registrarUsuario(uid, usuario.email, n);
        await actualizarFichaEnTareas(uid, { email: usuario.email, nombre: n });
        setTareas(prev => prev.map(t => (t.miembrosInfo?.[uid]
          ? { ...t, miembrosInfo: { ...t.miembrosInfo, [uid]: { email: usuario.email, nombre: n } } }
          : t)));
      } catch { /* el nombre ya quedó guardado; los demás lo verán al recargar */ }
    }
    return salioBien;
  };

  // ---------- tema, foto y colores (v5.1) ----------
  const cambiarTema = t => { setTema(t); guardarPreferencia({ tema: t }); };

  const cambiarFoto = async foto => {
    try {
      await guardarFoto(uid, foto);
      setFichas(prev => ({ ...prev, [uid]: { ...prev[uid], foto: foto || undefined } }));
      setAviso(foto ? 'Foto actualizada' : 'Foto quitada');
      return true;
    } catch {
      setError('No se pudo guardar la foto. ¿Publicaste las reglas de la v5.1?');
      return false;
    }
  };

  const guardarEquipos = async lista => {
    if (enPrueba) { setEquiposDemo(lista); return true; }
    return guardarPreferencia({ equipos: lista });
  };


  // ---------- compañeros (v5.1) ----------
  // enviarContacto devuelve un texto de error para mostrar, o null si salió bien.
  const enviarContacto = async email => {
    if (enPrueba) return 'En modo prueba no se envían solicitudes: son personas ficticias.';
    try {
      const persona = await buscarPorEmail(email);
      if (!persona) return 'No hay ninguna cuenta con ese email. Pedile que se registre en Al día.';
      const c = await enviarSolicitudContacto(uid, { email: usuario.email, nombre }, persona);
      setContactos(prev => [...prev.filter(x => x.id !== c.id), c]);
      setAviso(c.estado === 'aceptada' ? '¡Ya son compañeros!' : 'Solicitud enviada');
      return null;
    } catch {
      return 'No se pudo enviar la solicitud. Probá de nuevo.';
    }
  };

  const aceptarCompanero = async c => {
    try {
      if (!enPrueba) await aceptarContacto(c.id);
      setContactosVista(prev => prev.map(x => (x.id === c.id ? { ...x, estado: 'aceptada' } : x)));
      setAviso('¡Ya son compañeros!');
    } catch {
      setError('No se pudo aceptar la solicitud.');
    }
  };

  const borrarCompanero = async (c, motivo) => {
    try {
      if (!enPrueba) await borrarContacto(c.id);
      setContactosVista(prev => prev.filter(x => x.id !== c.id));
      setAviso({ rechazar: 'Solicitud rechazada', cancelar: 'Solicitud cancelada', eliminar: 'Compañero eliminado' }[motivo]);
    } catch {
      setError('No se pudo completar la acción.');
    }
  };

  if (cargando) return <p className="cargando">Cargando…</p>;
  if (!usuario) return <Login />; // sin sesión: solo se ve el login

  const cerrarSesion = async () => {
    try { await salir(); } catch { setError('No se pudo cerrar la sesión. Probá de nuevo.'); }
  };

  // Lo que comparten las tres secciones
  const comunes = { tareas: lista, ritmo, hpd, feriados, onAbrir: setAbierta, onNueva: () => setCreando(true) };

  return (
    <DatosApp.Provider value={{ fotoDe, equipos }}>
    <div className={'app' + (colapsado ? ' colapsado' : '')}>
      <Sidebar seccion={seccion} contadores={{ entregas: activas, notificaciones: solicitudes.length + pendientesRecibidas }} onIrA={irA} onNueva={() => setCreando(true)}
               colapsado={colapsado} onAlternar={alternarMenu}
               uid={uid} nombre={nombre} email={usuario.email}
               tema={tema} onCambiarTema={cambiarTema} onSalir={cerrarSesion} onBuscar={() => setBuscando(true)} />

      <main className="main">
        {enPrueba && (
          <p className="aviso-dev">
            Modo prueba: {modo === 'demo' ? 'entregas ficticias' : 'sin entregas'}. Los cambios no se guardan.
            <button className="link-btn" onClick={() => cambiarModo('real')}>Volver a mis datos</button>
          </p>
        )}
        {error && <p className="error error-pag">{error}</p>}


        {seccion === 'hoy' && <VistaHoy {...comunes} nombre={nombre} onVerEntregas={verEntregas} onVerRitmo={() => irA('ritmo')} />}
        {seccion === 'entregas' && <VistaEntregas key={filtroMateria} busquedaInicial={filtroMateria} {...comunes} vista={vista} onCambiarVista={cambiarVista} onMover={mover} onPasarTodasACalendar={pasarTodasACalendar} />}
        {seccion === 'ritmo' && <VistaRitmo {...comunes} onCambiarHoras={h => guardarPreferencia({ horasPorDia: h })} />}
        {seccion === 'companeros' && <VistaCompaneros uid={uidVista} miEmail={usuario.email} miNombre={nombre} contactos={contactosVista} tareas={lista}
                                                      onEnviar={enviarContacto} onAceptar={aceptarCompanero} onBorrar={borrarCompanero}
                                                      onGuardarEquipos={guardarEquipos} />}
        {seccion === 'notificaciones' && (
          <VistaNotificaciones uid={uidVista} invitaciones={solicitudes}
                               contactos={contactosVista.filter(c => c.estado === 'pendiente' && c.para === uidVista)}
                               onAceptarEntrega={aceptar} onRechazarEntrega={rechazar}
                               onAceptarCompanero={aceptarCompanero} onRechazarCompanero={c => borrarCompanero(c, 'rechazar')} />
        )}
        {seccion === 'ajustes' && (
          <VistaAjustes uid={uid} nombre={nombre} email={usuario.email} tieneFoto={Boolean(fichas[uid]?.foto)} conGoogle={esCuentaGoogle(usuario)}
                        onCambiarFoto={cambiarFoto} onCambiarNombre={cambiarNombre}
                        tema={tema} onCambiarTema={cambiarTema}
                        hpd={hpd} onCambiarHoras={h => guardarPreferencia({ horasPorDia: h })} onMisMaterias={() => setEditandoMaterias(true)}
                        onCargarPlan={f => { setPlanInicial(f); setEditandoMaterias(true); }}
                        carrera={prefs?.carrera || ''} onCambiarCarrera={c => guardarPreferencia({ carrera: c })}
                        onAyuda={() => irA('ayuda')} onVerBienvenida={() => setBienvenida(true)} modo={MOSTRAR_DEV ? modo : null} onCambiarModo={cambiarModo}
                        onReseteada={() => {
                          // v6: después de resetear, la app queda vacía sin recargar
                          setTareas([]); setInvitaciones([]);
                          setPrefs(p => ({ ...p, materias: [], coloresMaterias: {}, equipos: [] }));
                        }} />
        )}
        {seccion === 'ayuda' && <VistaAyuda />}
      </main>

      {/* El detalle se abre como panel lateral ENCIMA de la sección, sin perderla de vista */}
      {tareaAbierta && (
        <PanelDetalle
          key={tareaAbierta.id}
          tarea={tareaAbierta}
          ritmo={ritmo}
          hpd={hpd}
          materias={materias}
          uid={uidVista}
          feriados={feriados}
          onPasarACalendar={() => pasarACalendar(tareaAbierta)}
          onInvitar={invitar}
          onCancelarInvitacion={cancelarSolicitud}
          onQuitarMiembro={quitarPersona}
          onActualizar={(cambios, mensaje) => actualizar(tareaAbierta.id, cambios, mensaje)}
          onEliminar={() => eliminar(tareaAbierta.id)}
          onCerrar={() => setAbierta(null)}
        />
      )}

      {creando && <FormNueva materias={materias} ritmo={ritmo} miEmail={usuario.email} onCrear={crear} onCerrar={() => setCreando(false)}
                             onEditarMaterias={() => { setCreando(false); setEditandoMaterias(true); }} />}
      {buscando && (
        <Buscador tareas={lista} contactos={contactosVista} materias={materias} miUid={uidVista}
                  onCerrar={() => setBuscando(false)} onElegir={elegirResultado} />
      )}
      {editandoMaterias && <MisMaterias materias={misMaterias} onGuardar={lista => guardarPreferencia({ materias: lista })}
                                         archivoInicial={planInicial} onCerrar={() => { setEditandoMaterias(false); setPlanInicial(null); }} />}
      {/* Sugerencias de email al invitar: tus compañeros (v5.1) */}
      <datalist id="lista-companeros">{companeros.map(f => <option key={f.email} value={f.email}>{f.nombre}</option>)}</datalist>
      {bienvenida && (
        <Onboarding onTerminar={empezar} onSaltar={saltarBienvenida}
                    inicial={{ nombre: nombre || usuario.displayName || '', carrera: prefs?.carrera, universidad: prefs?.universidad,
                               materias: misMaterias, horasPorDia: prefs?.horasPorDia, vista }} />
      )}
      {aviso && <div className="toast">{aviso}</div>}
    </div>
    </DatosApp.Provider>
  );
}
