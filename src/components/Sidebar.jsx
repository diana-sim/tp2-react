import { useEffect, useRef, useState } from 'react';
import Icono from './Icono.jsx';
import Avatar from './Avatar.jsx';
import Mascota from './Mascota.jsx';

// Menú lateral (rediseño v6), de arriba a abajo:
//   logo · notificaciones · ── · las cuatro páginas · (espacio) · nueva entrega · tema · tu perfil
// Tocar el perfil abre un menú: tu nombre y Ajustes (llevan a Ajustes → Mi cuenta), Ayuda y Cerrar sesión.
// Se puede colapsar: queda angosto, solo con íconos.
const PAGINAS = [
  { clave: 'hoy', icono: 'hoy', texto: 'Hoy' },
  { clave: 'entregas', icono: 'lista', texto: 'Mis entregas' },
  { clave: 'ritmo', icono: 'ritmo', texto: 'Mi ritmo' },
  { clave: 'companeros', icono: 'grupo', texto: 'Compañeros' },
];
const TEMAS = [
  { clave: 'claro', icono: 'sol', texto: 'Claro' },
  { clave: 'oscuro', icono: 'luna', texto: 'Oscuro' },
  { clave: 'sistema', icono: 'pantalla', texto: 'Automático (como tu compu)' },
];
const NOTIFICACIONES = { clave: 'notificaciones', icono: 'campana', texto: 'Notificaciones', punto: true };

// contadores = { entregas, companeros, notificaciones } → numerito (o punto) al lado de cada sección
export default function Sidebar({ seccion, contadores = {}, onIrA, onNueva, colapsado, onAlternar, uid, nombre, email, tema, onCambiarTema, onSalir, onBuscar }) {
  const [menu, setMenu] = useState(false);   // menú del perfil abierto o cerrado
  const zonaPerfil = useRef(null);

  // El menú se cierra al tocar afuera o con Escape
  useEffect(() => {
    if (!menu) return;
    const afuera = e => { if (!zonaPerfil.current?.contains(e.target)) setMenu(false); };
    const tecla = e => e.key === 'Escape' && setMenu(false);
    document.addEventListener('mousedown', afuera);
    document.addEventListener('keydown', tecla);
    return () => { document.removeEventListener('mousedown', afuera); document.removeEventListener('keydown', tecla); };
  }, [menu]);

  // Cada opción del menú hace lo suyo y cierra el menú
  const elegir = accion => () => { setMenu(false); accion(); };

  const item = s => {
    const n = contadores[s.clave] || 0;
    return (
      <button key={s.clave} className={'sb-item' + (seccion === s.clave ? ' on' : '')}
              onClick={() => onIrA(s.clave)} title={colapsado ? s.texto : undefined} aria-label={s.texto}
              aria-current={seccion === s.clave ? 'page' : undefined}>
        <span className="sb-ico">
          <Icono nombre={s.icono} tamano={18} />
          {s.punto && n > 0 && <i className="sb-punto" aria-hidden="true"></i>}
        </span>
        <span className="sb-txt">{s.texto}</span>
        {n > 0 && <span className="sb-cnt">{n}</span>}
      </button>
    );
  };

  return (
    <aside className="sb">
      <div className="sb-cab">
        <div className="sb-logo"><Icono nombre="check" /></div>
        <span className="sb-marca sb-txt">Al día</span>
        <button className="sb-toggle" onClick={onAlternar}
                aria-label={colapsado ? 'Expandir menú' : 'Colapsar menú'} title={colapsado ? 'Expandir menú' : 'Colapsar menú'}>
          <Icono nombre="flecha" tamano={14} />
        </button>
      </div>

      {/* v7: buscador (también se abre con Cmd/Ctrl + K) */}
      <button className="sb-buscar" onClick={onBuscar} aria-label="Buscar" title={colapsado ? 'Buscar (⌘K)' : undefined}>
        <Icono nombre="buscar" tamano={17} /><span className="sb-txt">Buscar</span><kbd className="sb-txt">⌘K</kbd>
      </button>
      <nav className="sb-grupo sb-notis" aria-label="Notificaciones">{item(NOTIFICACIONES)}</nav>
      <div className="sb-sep" role="separator"></div>
      <nav className="sb-grupo sb-paginas" aria-label="Secciones">{PAGINAS.map(item)}</nav>

      <div className="sb-espacio"></div>

      {/* La acción principal, con Posti (como la tarjeta de la referencia) */}
      <div className="sb-cta">
        <Mascota pose="saludando" tamano={64} />
        <p className="sb-txt">¿Algo nuevo para entregar?</p>
        <button className="btn btn-pri sb-nueva" onClick={onNueva} title="Nueva entrega" aria-label="Nueva entrega">
          <Icono nombre="mas" /><span className="sb-txt">Nueva entrega</span>
        </button>
      </div>

      {/* Tema: tres botones con ícono. Automático = sigue a la compu o al celular. */}
      <div className="sb-tema" role="radiogroup" aria-label="Tema">
        {TEMAS.map(t => (
          <button key={t.clave} role="radio" aria-checked={tema === t.clave} className={tema === t.clave ? 'on' : ''}
                  onClick={() => onCambiarTema(t.clave)} title={t.texto} aria-label={t.texto}>
            <Icono nombre={t.icono} tamano={16} />
          </button>
        ))}
      </div>

      {/* Perfil: abre un menú con lo de tu cuenta (como el de muchas apps) */}
      <div className="sb-perfil-w" ref={zonaPerfil}>
        {menu && (
          <div className="sb-menu" role="menu" aria-label="Tu cuenta">
            {/* Tocar tu nombre lleva a Ajustes, donde está "Mi cuenta" */}
            <button role="menuitem" className="sb-menu-quien" onClick={elegir(() => onIrA('ajustes'))}>
              <Avatar uid={uid} ficha={{ nombre, email }} />
              <span><b>{nombre || 'Sin nombre'}</b><span>{email}</span></span>
            </button>
            <div className="sb-menu-sep"></div>
            <button role="menuitem" onClick={elegir(() => onIrA('ajustes'))}><Icono nombre="ajustes" tamano={18} />Ajustes</button>
            <div className="sb-menu-sep"></div>
            <button role="menuitem" onClick={elegir(() => onIrA('ayuda'))}><Icono nombre="ayuda" tamano={18} />Ayuda</button>
            <button role="menuitem" onClick={elegir(onSalir)}><Icono nombre="salir" tamano={18} />Cerrar sesión</button>
          </div>
        )}
        <button className={'sb-perfil' + (menu ? ' on' : '')} onClick={() => setMenu(!menu)}
                aria-label="Tu cuenta" aria-haspopup="menu" aria-expanded={menu}>
          <Avatar uid={uid} ficha={{ nombre, email }} />
          <span className="sb-txt sb-perfil-txt">
            <span className="sb-perfil-n">{nombre || email}</span>
            <span className="sb-perfil-s">{email}</span>
          </span>
          <span className="sb-txt sb-perfil-f"><Icono nombre="flecha" tamano={14} /></span>
        </button>
      </div>
    </aside>
  );
}
