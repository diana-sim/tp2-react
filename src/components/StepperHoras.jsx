import { useState } from 'react';

// Horas por día (v6): un "stepper" con − y +, y el número se puede escribir.
// Acepta de 1 a 24 horas enteras. Se guarda al tocar − / + o al salir del campo (o Enter).
const MIN = 1;
const MAX = 24;
const acotar = n => Math.min(MAX, Math.max(MIN, Math.round(n)));

export default function StepperHoras({ valor, onCambiar }) {
  const [texto, setTexto] = useState(null); // lo que se está escribiendo (null = muestra el valor guardado)

  const cambiar = n => { setTexto(null); if (acotar(n) !== valor) onCambiar(acotar(n)); };
  const confirmar = () => {
    if (texto === null) return;
    const n = Number(texto.replace(',', '.'));
    if (texto.trim() === '' || Number.isNaN(n)) setTexto(null); // vacío o inválido: vuelve al anterior
    else cambiar(n);
  };

  return (
    <div className="stepper" role="group" aria-label="Horas por día">
      <button type="button" onClick={() => cambiar(valor - 1)} disabled={valor <= MIN} aria-label="Una hora menos">−</button>
      <label>
        {/* El ancho del campo sigue a la cantidad de cifras, así "7 horas" queda centrado */}
        <input type="text" inputMode="numeric" aria-label="Horas por día" value={texto ?? valor}
               style={{ width: `${Math.max(String(texto ?? valor).length, 1) + 0.6}ch` }}
               onChange={e => setTexto(e.target.value)} onBlur={confirmar}
               onKeyDown={e => e.key === 'Enter' && e.currentTarget.blur()} />
        <span>{valor === 1 ? 'hora' : 'horas'}</span>
      </label>
      <button type="button" onClick={() => cambiar(valor + 1)} disabled={valor >= MAX} aria-label="Una hora más">+</button>
    </div>
  );
}
