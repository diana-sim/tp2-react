import { entregasCerradas, horasEstimadas, describirRitmo, MIN_CERRADAS } from '../lib/calculos.js';
import { fmtHoras, fmtFecha } from '../lib/formato.js';
import Mascota from '../components/Mascota.jsx';
import StepperHoras from '../components/StepperHoras.jsx';
import GraficoTendencia from '../components/GraficoTendencia.jsx';

// Sección "Mi ritmo" (rediseño v6): qué aprendió la app sobre cómo calculás el tiempo,
// qué te conviene hacer con eso, y cómo vas evolucionando, con gráficos.
const desvio = t => Math.round((t.horasReales / horasEstimadas(t) - 1) * 100); // +40 = te llevó 40% más
const textoPct = p => (Math.abs(p) <= 5 ? 'justo' : `${p > 0 ? '+' : '−'}${Math.abs(p)}%`);
const claseDe = p => (p > 5 ? 'ritmo-sub' : p < -5 ? 'ritmo-sobre' : 'ritmo-bien');

export default function VistaRitmo({ tareas, ritmo, hpd, onAbrir, onCambiarHoras }) {
  const desc = describirRitmo(ritmo);
  const cerradas = entregasCerradas(tareas);
  const porFecha = [...cerradas].sort((a, b) => (a.fechaEntrega || '').localeCompare(b.fechaEntrega || ''));
  const recientes = [...porFecha].reverse();
  const maximo = Math.max(1, ...cerradas.map(t => Math.max(horasEstimadas(t), t.horasReales)));
  const pct = Math.round((ritmo.bruto - 1) * 100); // con signo: + subestimás, − sobrestimás

  // ¿Mejorás? Comparamos el error promedio de la primera mitad con el de la segunda.
  const mitad = Math.floor(porFecha.length / 2);
  const errorProm = lista => lista.reduce((a, t) => a + Math.abs(desvio(t)), 0) / (lista.length || 1);
  const antes = errorProm(porFecha.slice(0, mitad));
  const ahora = errorProm(porFecha.slice(porFecha.length - mitad));
  const tendencia = porFecha.length < 4 ? null
    : ahora < antes - 5 ? { tipo: 'mejora', texto: `Cada vez calculás mejor: le errabas un ${Math.round(antes)}% y ahora un ${Math.round(ahora)}%.` }
    : ahora > antes + 5 ? { tipo: 'empeora', texto: `Últimamente le errás más: pasaste de un ${Math.round(antes)}% a un ${Math.round(ahora)}%.` }
    : { tipo: 'igual', texto: `Le errás parecido que antes: alrededor de un ${Math.round(ahora)}%.` };

  // Por materia: desvío de cada una, para el gráfico de barras desde el centro
  const porMateria = {};
  cerradas.forEach(t => {
    const mt = (porMateria[t.materia] ||= { est: 0, real: 0, n: 0 });
    mt.est += horasEstimadas(t); mt.real += t.horasReales; mt.n += 1;
  });
  const materias = Object.entries(porMateria)
    .map(([nombre, mt]) => ({ nombre, n: mt.n, pct: Math.round((mt.real / mt.est - 1) * 100) }))
    .sort((a, b) => b.pct - a.pct);
  const topeMat = Math.max(25, ...materias.map(mt => Math.abs(mt.pct)));
  const peor = materias.reduce((p, mt) => (!p || Math.abs(mt.pct) > Math.abs(p.pct) ? mt : p), null);

  // Posición del marcador en el medidor: −100% (izquierda) a +100% (derecha)
  const posMedidor = 50 + Math.max(-100, Math.min(100, pct)) / 2;

  return (
    <>
      <div className="head">
        <div>
          <h1>Mi ritmo</h1>
          <p className="sub">Comparo lo que calculás que te lleva cada entrega con lo que te llevó de verdad.</p>
        </div>
      </div>

      <div className="ritmo-arriba">
        {/* ---------- veredicto + medidor + consejo ---------- */}
        <section className="card ritmo-veredicto">
          {!ritmo.conocido ? (
            <div className="con-mascota">
              <Mascota pose="pensando" tamano={84} />
              <div>
                <p className="ritmo-tit grande">{desc.titulo}</p>
                <p className="ritmo-txt">{desc.texto}</p>
                <div className="progreso-aprendo" aria-label={`${ritmo.cerradas} de ${MIN_CERRADAS} entregas`}>
                  {Array.from({ length: MIN_CERRADAS }, (_, i) => <i key={i} className={i < ritmo.cerradas ? 'on' : ''}></i>)}
                  <span>{ritmo.cerradas} de {MIN_CERRADAS} entregas terminadas con horas</span>
                </div>
              </div>
            </div>
          ) : (
            <>
              <p className={'ritmo-tit grande ritmo-' + desc.tipo}>{desc.titulo}</p>

              {/* Medidor: dónde estás entre "te sobra tiempo" y "te falta tiempo" */}
              <div className="medidor" role="img" aria-label={`Te llevan un ${Math.abs(pct)}% ${pct >= 0 ? 'más' : 'menos'} de lo que calculás`}>
                <div className="medidor-barra"><i className="medidor-justo"></i></div>
                <span className={'medidor-marca ritmo-' + desc.tipo} style={{ left: posMedidor + '%' }}>
                  <b>{textoPct(pct)}</b>
                </span>
                <div className="medidor-etq"><span>Te sobra tiempo</span><span>Justo</span><span>Te falta tiempo</span></div>
              </div>

              {/* Consejo: qué hacer con este dato */}
              <div className={'consejo consejo-' + desc.tipo}>
                <p className="consejo-t">
                  {desc.tipo === 'sub' && <>Cuando calcules una entrega, <b>sumale un {Math.abs(pct)}%</b> de tiempo.</>}
                  {desc.tipo === 'sobre' && <>Podés <b>calcular un {Math.abs(pct)}% menos</b> y te sigue alcanzando: ese tiempo te queda para otras entregas.</>}
                  {desc.tipo === 'bien' && <>Lo que calculás se cumple. <b>Seguí así.</b></>}
                </p>
                {desc.tipo !== 'bien' && (
                  <div className="consejo-ej">
                    <span>Si pensás</span><b>4 h</b><span aria-hidden="true">→</span><span>reservá</span><b>{fmtHoras(4 * ritmo.factor)}</b>
                  </div>
                )}
              </div>
              <p className="aviso">Basado en {ritmo.cerradas} {ritmo.cerradas === 1 ? 'entrega terminada' : 'entregas terminadas'}. Ya lo uso solo para avisarte si llegás a cada entrega.</p>
            </>
          )}
        </section>

        {/* ---------- disponibilidad ---------- */}
        <section className="card">
          <div className="card-h"><h2>Tu tiempo para estudiar</h2></div>
          <p className="aviso aviso-arriba">Horas por día que le podés dedicar a la facu.</p>
          <StepperHoras valor={hpd} onCambiar={onCambiarHoras} />
          <p className="aviso">
            Con {hpd} {hpd === 1 ? 'hora' : 'horas'} por día, una entrega que calculás en 10 h te lleva
            {' '}{Math.ceil((10 * ritmo.factor) / hpd)} {Math.ceil((10 * ritmo.factor) / hpd) === 1 ? 'día' : 'días'} de estudio{ritmo.conocido && desc.tipo !== 'bien' ? ' a tu ritmo' : ''}.
          </p>
        </section>
      </div>

      {/* ---------- tendencia ---------- */}
      {porFecha.length >= 2 && (
        <section className="card">
          <div className="card-h">
            <h2>Cómo venís calculando</h2>
            <span className="leyenda-mini"><i style={{ background: 'var(--rosa-t)' }}></i> te llevó más <i style={{ background: 'var(--oliva-t)' }}></i> justo <i style={{ background: 'var(--celeste-t)' }}></i> te llevó menos</span>
          </div>
          {tendencia && <p className={'tendencia-frase tendencia-' + tendencia.tipo}>{tendencia.texto}</p>}
          <GraficoTendencia puntos={porFecha.map(t => ({ id: t.id, titulo: t.titulo, fecha: t.fechaEntrega, pct: desvio(t) }))} onAbrir={onAbrir} />
          <p className="aviso">Cada punto es una entrega terminada, en orden de fecha. Cuanto más cerca de la línea del medio, mejor calculaste. Tocá un punto para abrirla.</p>
        </section>
      )}

      <div className="ritmo-abajo">
        {/* ---------- calculado vs real ---------- */}
        <section className="card">
          <div className="card-h">
            <h2>Calculado vs. real</h2>
            <span className="leyenda-mini"><i className="l-est"></i> calculado <i className="l-real"></i> real</span>
          </div>
          {recientes.length === 0 ? (
            <p className="aviso aviso-arriba">Cuando termines una entrega y cargues cuánto te llevó, aparece acá.</p>
          ) : (
            recientes.map(t => {
              const est = horasEstimadas(t);
              const d = desvio(t);
              return (
                <button key={t.id} className="comp" onClick={() => onAbrir(t.id)}>
                  <div className="comp-t">
                    <span className="comp-nom">{t.titulo}</span>
                    <span className="comp-meta">{t.materia} · {fmtFecha(t.fechaEntrega)}</span>
                  </div>
                  <div className="comp-barras">
                    <div className="comp-b"><i className="l-est" style={{ width: (est / maximo) * 100 + '%' }}></i><span>{fmtHoras(est)}</span></div>
                    <div className="comp-b"><i className="l-real" style={{ width: (t.horasReales / maximo) * 100 + '%' }}></i><span>{fmtHoras(t.horasReales)}</span></div>
                  </div>
                  <span className={'comp-dif ' + claseDe(d)}>{textoPct(d)}</span>
                </button>
              );
            })
          )}
        </section>

        {/* ---------- por materia: barras desde el centro ---------- */}
        {materias.length > 0 && (
          <section className="card">
            <div className="card-h"><h2>Por materia</h2></div>
            <div className="divergente">
              <div className="div-cab"><span></span><span className="div-cab-l"><span>← menos</span><span>más →</span></span><span></span></div>
              {materias.map(mt => (
                <div key={mt.nombre} className="div-fila">
                  <span className="div-nom">{mt.nombre} <span className="nota">({mt.n})</span></span>
                  <div className="div-pista">
                    <i className={mt.pct > 5 ? 'mas' : mt.pct < -5 ? 'menos' : 'justo'}
                       style={mt.pct >= 0
                         ? { left: '50%', width: Math.max(1.5, (mt.pct / topeMat) * 50) + '%' }
                         : { right: '50%', width: Math.max(1.5, (-mt.pct / topeMat) * 50) + '%' }}></i>
                  </div>
                  <b className={'div-val ' + claseDe(mt.pct)}>{textoPct(mt.pct)}</b>
                </div>
              ))}
            </div>
            {materias.length > 1 && peor && Math.abs(peor.pct) > 5 && (
              <p className="aviso">
                En <b>{peor.nombre}</b> es donde más le errás: {peor.pct > 0 ? 'ahí sumale más tiempo a lo que calcules.' : 'ahí podés calcular menos tiempo.'}
              </p>
            )}
          </section>
        )}
      </div>
    </>
  );
}
