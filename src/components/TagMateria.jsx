// Etiqueta de la materia. v6: siempre en gris. El color en la app se reserva para la urgencia
// (Vencida, Justo, Con tiempo…) y para las columnas del tablero, así no hay dos códigos mezclados.
export default function TagMateria({ materia }) {
  return <span className="tag tag-materia">{materia}</span>;
}
