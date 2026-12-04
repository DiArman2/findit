// Las imágenes se guardan en base64 en localStorage (~5 MB): se reducen antes de guardarlas.
const LADO_MAXIMO = 800;
const CALIDAD = 0.75;
const TIPOS = ['image/jpeg', 'image/png', 'image/webp'];

/** Tamaño final conservando la proporción; nunca agranda. */
export function escalar(ancho: number, alto: number, maximo = LADO_MAXIMO): { ancho: number; alto: number } {
  const factor = Math.min(1, maximo / Math.max(ancho, alto));
  return { ancho: Math.max(1, Math.round(ancho * factor)), alto: Math.max(1, Math.round(alto * factor)) };
}

/** Devuelve la imagen como JPEG en data URL. Lanza un error si el archivo no es una imagen legible. */
export async function comprimirImagen(archivo: File): Promise<string> {
  if (!TIPOS.includes(archivo.type)) throw new Error('tipo no admitido');
  const mapa = await createImageBitmap(archivo);
  try {
    const { ancho, alto } = escalar(mapa.width, mapa.height);
    const lienzo = document.createElement('canvas');
    lienzo.width = ancho;
    lienzo.height = alto;
    const ctx = lienzo.getContext('2d');
    if (!ctx) throw new Error('canvas no disponible');
    ctx.fillStyle = '#fff'; // JPEG no tiene transparencia
    ctx.fillRect(0, 0, ancho, alto);
    ctx.drawImage(mapa, 0, 0, ancho, alto);
    return lienzo.toDataURL('image/jpeg', CALIDAD);
  } finally {
    mapa.close();
  }
}
