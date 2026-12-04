// Filtrado y búsqueda de publicaciones (RF04 y RF05). Función pura para poder probarla.
import { FiltroPublicaciones, Publicacion } from '../models/models';
import { palabrasClave } from './matching';

export function normalizar(texto: string): string {
  return texto.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
}

export function filtrarPublicaciones(lista: Publicacion[], f: Partial<FiltroPublicaciones>): Publicacion[] {
  const terminos = f.q ? [...palabrasClave(f.q)] : [];
  const qPlano = f.q ? normalizar(f.q) : '';

  return lista
    .filter((p) => !f.tipo || p.tipo === f.tipo)
    .filter((p) => !f.categoriaId || p.categoriaId === Number(f.categoriaId))
    .filter((p) => !f.lugarId || p.lugarId === Number(f.lugarId))
    .filter((p) => !f.desde || p.fechaEvento >= f.desde)
    .filter((p) => !f.hasta || p.fechaEvento <= f.hasta)
    .filter((p) => {
      if (!qPlano) return true;
      const texto = normalizar(`${p.titulo} ${p.descripcion}`);
      // Si la búsqueda solo tiene palabras cortas, se busca el texto tal cual.
      return terminos.length ? terminos.every((t) => texto.includes(t)) : texto.includes(qPlano);
    })
    .sort((a, b) => b.fechaEvento.localeCompare(a.fechaEvento));
}
