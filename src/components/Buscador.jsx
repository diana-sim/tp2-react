import { useEffect, useMemo, useRef, useState } from 'react';
import { buscarTodo, resaltar } from '../lib/buscar.js';
import { fmtFecha } from '../lib/formato.js';
import Icono from './Icono.jsx';
import Avatar from './Avatar.jsx';

// Buscador (v7): una ventana tipo "paleta" que busca en entregas, materias y compañeros.
// Se abre desde la barra lateral o con Cmd/Ctrl + K. Con las flechas te movés y con Enter abrís.
// La lógica de búsqueda está en src/lib/buscar.js (métodos de array).
const ICONO = { entrega: 'lista', materia: 'libro', companero: 'grupo' };

export default function Buscador({ tareas, contactos, materias, miUid, onElegir, onCerrar }) {
  const [consulta, setConsulta] = useState('');
  const [activo, setActivo] = useState(0);          // posición del resultado marcado
  const lista = useRef(null);

  // useMemo: solo vuelve a buscar cuando cambia lo escrito o los datos
  const { grupos, plana, total } = useMemo(
    () => buscarTodo({ tareas, contactos, materias, miUid }, consulta),
    [tareas, contactos, materias, miUid, consulta],
  );

  // Escape cierra
  useEffect(() => {
    const tecla = e => e.key === 'Escape' && onCerrar();
    window.addEventListener('keydown', tecla);
    return () => window.removeEventListener('keydown', tecla);
  }, [onCerrar]);

  // Que el resultado marcado siempre se vea
  useEffect(() => {
    lista.current?.querySelector('[data-activo="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [activo]);

  const teclas = e => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActivo(a => Math.min(a + 1, plana.length - 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActivo(a => Math.max(a - 1, 0)); }
    if (e.key === 'Enter' && plana[activo]) { e.preventDefault(); onElegir(plana[activo]); }
  };

  const Resaltado = ({ texto }) => {
    const [antes, medio, despues] = resaltar(texto, consulta);
    return <>{antes}{medio && <mark>{medio}</mark>}{despues}</>;
  };

  return (
    <>
      <div className="fondo-mod" onClick={onCerrar}></div>
      <div className="mod-cont buscador-cont">
        <div className="buscador" role="dialog" aria-label="Buscar">
          <div className="buscador-campo">
            <Icono nombre="buscar" tamano={20} />
            <input autoFocus value={consulta} placeholder="Buscá entregas, materias o compañeros"
                   aria-label="Buscar" onKeyDown={teclas}
                   onChange={e => { setConsulta(e.target.value); setActivo(0); }} />
            <kbd>Esc</kbd>
          </div>

          <div className="buscador-res" ref={lista}>
            {!consulta.trim() && (
              <div className="buscador-vacio">
                <p><b>¿Qué estás buscando?</b></p>
                <p className="aviso">Probá con el nombre de una entrega ("TP"), una materia o un compañero. No hace falta poner tildes.</p>
              </div>
            )}
            {consulta.trim() && total === 0 && (
              <div className="buscador-vacio"><p><b>No encontré nada con "{consulta}"</b></p><p className="aviso">Revisá cómo está escrito o probá con otra palabra.</p></div>
            )}

            {grupos.map(g => (
              <div key={g.clave} className="buscador-grupo">
                <h3>{g.titulo} <span>{g.items.length}</span></h3>
                {g.items.map(item => {
                  const n = plana.indexOf(item); // indexOf: qué número es en la lista plana (para las flechas)
                  return (
                    <button key={item.tipo + item.id} className={'buscador-item' + (n === activo ? ' on' : '')}
                            data-activo={n === activo} onMouseEnter={() => setActivo(n)} onClick={() => onElegir(item)}>
                      <span className="buscador-ico">
                        {item.tipo === 'companero'
                          ? <Avatar uid={item.id} ficha={item.ficha} clase="avatar-xs" />
                          : <Icono nombre={ICONO[item.tipo]} tamano={16} />}
                      </span>
                      <span className="buscador-txt">
                        <span className="buscador-tit"><Resaltado texto={item.titulo} /></span>
                        <span className="buscador-det">
                          {item.tipo === 'entrega' && <><Resaltado texto={item.detalle} />{item.fecha && ` · ${fmtFecha(item.fecha)}`}{item.terminada && ' · terminada'}</>}
                          {item.tipo === 'materia' && `${item.cantidad} ${item.cantidad === 1 ? 'entrega' : 'entregas'}`}
                          {item.tipo === 'companero' && <Resaltado texto={item.detalle} />}
                        </span>
                      </span>
                      <Icono nombre="flecha" tamano={14} />
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="buscador-pie">
            <span><kbd>↑</kbd><kbd>↓</kbd> moverte</span>
            <span><kbd>Enter</kbd> abrir</span>
            {total > 0 && <span className="buscador-total">{total} {total === 1 ? 'resultado' : 'resultados'}</span>}
          </div>
        </div>
      </div>
    </>
  );
}
