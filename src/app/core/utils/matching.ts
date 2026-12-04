// Motor de coincidencias (RF07). Implementa la fórmula de la sección 3.10 del informe:
// puntaje = 0.35·categoría + 0.25·lugar + 0.20·fecha + 0.20·texto
import { CalculoCoincidencia, Lugar, Publicacion } from '../models/models';

export const PESOS = { categoria: 0.35, lugar: 0.25, fecha: 0.2, texto: 0.2 } as const;
export const VENTANA_DIAS = 15;
export const UMBRAL_POR_DEFECTO = 0.6;
/**
 * Parecido mínimo entre descripciones para sugerir una coincidencia. Sin esto, categoría + lugar
 * ya suman 0.60 (el umbral) y cualquier objeto de la misma categoría en el mismo sitio se
 * sugeriría aunque las descripciones no tengan ni una palabra en común.
 */
export const TEXTO_MINIMO = 0.1;

const STOPWORDS = new Set([
  'el', 'la', 'los', 'las', 'un', 'una', 'unos', 'unas', 'de', 'del', 'en', 'con', 'sin', 'por', 'para',
  'y', 'o', 'que', 'se', 'mi', 'mis', 'su', 'sus', 'al', 'lo', 'es', 'muy', 'tiene', 'esta', 'este',
]);

/** Normaliza un texto: minúsculas, sin tildes, sin signos; devuelve el conjunto de palabras clave. */
export function palabrasClave(texto: string): Set<string> {
  const limpio = texto
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9ñ\s]/g, ' ');
  return new Set(limpio.split(/\s+/).filter((p) => p.length > 2 && !STOPWORDS.has(p)));
}

/** Similitud de Jaccard entre dos textos (0 a 1). */
export function similitudTexto(a: string, b: string): number {
  const A = palabrasClave(a);
  const B = palabrasClave(b);
  if (A.size === 0 || B.size === 0) return 0;
  let interseccion = 0;
  A.forEach((p) => {
    if (B.has(p)) interseccion++;
  });
  return interseccion / (A.size + B.size - interseccion);
}

export function diasEntre(fechaA: string, fechaB: string): number {
  const ms = Math.abs(new Date(fechaA).getTime() - new Date(fechaB).getTime());
  return Math.round(ms / 86_400_000);
}

/** 1 mismo lugar, 0.5 lugar cercano, 0 otro. */
export function puntajeLugar(idA: number, idB: number, lugares: Lugar[]): number {
  if (idA === idB) return 1;
  const a = lugares.find((l) => l.id === idA);
  return a?.cercanos.includes(idB) ? 0.5 : 0;
}

/**
 * Calcula la coincidencia entre una publicación y un candidato.
 * Devuelve null si el candidato no cumple las condiciones de filtrado previo
 * (tipo opuesto, ambos activos, misma categoría y fecha dentro de ±15 días).
 */
export function calcularCoincidencia(p: Publicacion, c: Publicacion, lugares: Lugar[]): CalculoCoincidencia | null {
  if (p.id === c.id || p.tipo === c.tipo) return null;
  if (p.estado !== 'activa' || c.estado !== 'activa') return null;
  if (p.categoriaId !== c.categoriaId) return null;
  const dias = diasEntre(p.fechaEvento, c.fechaEvento);
  if (dias > VENTANA_DIAS) return null;

  const desglose = {
    categoria: 1,
    lugar: puntajeLugar(p.lugarId, c.lugarId, lugares),
    fecha: 1 - dias / VENTANA_DIAS,
    texto: similitudTexto(`${p.titulo} ${p.descripcion}`, `${c.titulo} ${c.descripcion}`),
  };
  const puntaje =
    PESOS.categoria * desglose.categoria +
    PESOS.lugar * desglose.lugar +
    PESOS.fecha * desglose.fecha +
    PESOS.texto * desglose.texto;

  return { publicacion: c, puntaje: Math.round(puntaje * 100) / 100, desglose };
}

/** Lista de coincidencias sobre el umbral, ordenadas de mayor a menor puntaje. */
export function buscarCoincidencias(
  p: Publicacion,
  todas: Publicacion[],
  lugares: Lugar[],
  umbral = UMBRAL_POR_DEFECTO,
): CalculoCoincidencia[] {
  return todas
    .map((c) => calcularCoincidencia(p, c, lugares))
    .filter((x): x is CalculoCoincidencia => x !== null && x.puntaje >= umbral && x.desglose.texto >= TEXTO_MINIMO)
    .sort((a, b) => b.puntaje - a.puntaje);
}

/**
 * Compara la respuesta de un reclamante con la respuesta correcta de la pregunta de verificación.
 * Devuelve un valor de 0 a 1. Es solo una ayuda visual para quien encontró el objeto:
 * la decisión de aceptar o rechazar siempre la toma esa persona.
 */
export function similitudRespuesta(esperada: string, recibida: string): number {
  return similitudTexto(esperada, recibida);
}
