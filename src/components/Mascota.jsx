// Posti, la mascota de Al día: un post-it que te acompaña.
// Las imágenes están en /public/mascota en formato WebP (más livianas que PNG, con transparencia).
// Es decorativa: el texto de al lado ya dice lo importante, por eso alt="".
//   pose: 'saludando' | 'pensando' | 'festejando' | 'preocupada'
export default function Mascota({ pose, tamano = 80 }) {
  return (
    <img className="mascota" src={`/mascota/${pose}.webp`} width={tamano} alt="" aria-hidden="true" draggable="false" />
  );
}
