// Resaltado de palabras en común entre dos publicaciones (sin innerHTML: se devuelven fragmentos).
import { palabrasClave } from '../../core/utils/matching';

export interface Fragmento {
  texto: string;
  comun: boolean;
}

/** Palabras clave presentes en ambos textos, con las mismas reglas que el motor de coincidencias. */
export function palabrasComunes(a: string, b: string): Set<string> {
  const B = palabrasClave(b);
  return new Set([...palabrasClave(a)].filter((p) => B.has(p)));
}

export function fragmentar(texto: string, comunes: ReadonlySet<string>): Fragmento[] {
  const partes = texto.normalize('NFC').split(/([\p{L}\p{N}]+)/u).filter(Boolean);
  return partes.map((p) => ({ texto: p, comun: [...palabrasClave(p)].some((c) => comunes.has(c)) }));
}
