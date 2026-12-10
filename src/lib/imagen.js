// Foto de perfil (v5.1): se recorta y se achica EN EL NAVEGADOR con un <canvas>,
// y se guarda como texto (data URL JPEG de ~10 KB) en Firestore.
// Así no hace falta Firebase Storage, que pide el plan pago.
export class ErrorFoto extends Error {}

const LADO = 160;       // px: alcanza para avatares nítidos en pantallas de alta densidad
const CALIDAD = 0.82;   // JPEG

const cargarImagen = archivo => new Promise((resolver, rechazar) => {
  const url = URL.createObjectURL(archivo);
  const img = new Image();
  img.onload = () => { URL.revokeObjectURL(url); resolver(img); };
  img.onerror = () => { URL.revokeObjectURL(url); rechazar(new ErrorFoto('No se pudo abrir esa imagen.')); };
  img.src = url;
});

// Recorta el cuadrado del centro y lo achica a LADO × LADO.
export async function prepararFoto(archivo) {
  if (!archivo.type.startsWith('image/')) throw new ErrorFoto('Elegí una imagen (JPG, PNG o WebP).');
  if (archivo.size > 15 * 1024 * 1024) throw new ErrorFoto('La imagen pesa más de 15 MB.');
  const img = await cargarImagen(archivo);
  const lado = Math.min(img.naturalWidth, img.naturalHeight);
  const lienzo = document.createElement('canvas');
  lienzo.width = LADO; lienzo.height = LADO;
  const ctx = lienzo.getContext('2d');
  ctx.drawImage(img, (img.naturalWidth - lado) / 2, (img.naturalHeight - lado) / 2, lado, lado, 0, 0, LADO, LADO);
  return lienzo.toDataURL('image/jpeg', CALIDAD);
}
