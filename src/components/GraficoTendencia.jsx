import { useEffect, useRef, useState } from 'react';
import { fmtFecha } from '../lib/formato.js';

// Tendencia (v6): cuánto le erraste a cada entrega terminada, en orden de fecha.
// Arriba de la línea del medio = te llevó más de lo que calculaste; abajo = menos.
// puntos = [{ id, titulo, fecha, pct }]  (pct: +40 = te llevó 40% más)
export default function GraficoTendencia({ puntos, onAbrir }) {
  const caja = useRef(null);
  const [ancho, setAncho] = useState(600);

  // El SVG se dibuja al ancho real de la tarjeta, así el texto no se deforma
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setAncho(Math.round(e.contentRect.width)));
    ro.observe(caja.current);
    return () => ro.disconnect();
  }, []);

  const alto = 220;
  const m = { izq: 52, der: 16, arr: 18, aba: 30 };
  const tope = Math.max(50, Math.ceil(Math.max(...puntos.map(p => Math.abs(p.pct))) / 50) * 50); // escala simétrica redonda (50, 100, 150…)
  const x = i => m.izq + (puntos.length === 1 ? (ancho - m.izq - m.der) / 2 : (i * (ancho - m.izq - m.der)) / (puntos.length - 1));
  const y = pct => m.arr + ((tope - pct) / (2 * tope)) * (alto - m.arr - m.aba);
  const color = pct => (pct > 5 ? 'var(--rosa-t)' : pct < -5 ? 'var(--celeste-t)' : 'var(--oliva-t)');
  const linea = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.pct)}`).join(' ');
  const cadaCuanto = Math.ceil(puntos.length / Math.max(1, Math.floor((ancho - m.izq) / 90))); // fechas sin pisarse

  return (
    <div className="tendencia" ref={caja}>
      <svg width={ancho} height={alto} role="img" aria-label="Cuánto le erraste a cada entrega, en orden de fecha">
        {/* Zonas: arriba "te llevó más", abajo "te llevó menos" */}
        <rect x={m.izq} y={m.arr} width={ancho - m.izq - m.der} height={y(0) - m.arr} className="zona-mas" />
        <rect x={m.izq} y={y(0)} width={ancho - m.izq - m.der} height={alto - m.aba - y(0)} className="zona-menos" />
        {[tope, tope / 2, 0, -tope / 2, -tope].map(v => (
          <g key={v}>
            <line x1={m.izq} x2={ancho - m.der} y1={y(v)} y2={y(v)} className={v === 0 ? 'eje-cero' : 'eje'} />
            <text x={m.izq - 8} y={y(v) + 4} textAnchor="end" className="eje-t">{v === 0 ? 'justo' : `${v > 0 ? '+' : '−'}${Math.abs(v)}%`}</text>
          </g>
        ))}
        <path d={linea} className="tend-linea" />
        {puntos.map((p, i) => (
          <g key={p.id} className="tend-punto" onClick={() => onAbrir(p.id)} tabIndex={0}
             onKeyDown={e => e.key === 'Enter' && onAbrir(p.id)}>
            <title>{`${p.titulo}: ${p.pct > 0 ? '+' : ''}${p.pct}%`}</title>
            <circle cx={x(i)} cy={y(p.pct)} r="7" fill={color(p.pct)} />
            {i % cadaCuanto === 0 && <text x={x(i)} y={alto - 8} textAnchor="middle" className="eje-t">{fmtFecha(p.fecha)}</text>}
          </g>
        ))}
      </svg>
    </div>
  );
}
