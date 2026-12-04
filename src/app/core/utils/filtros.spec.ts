import { PUBLICACIONES } from '../data/mock-data';
import { filtrarPublicaciones } from './filtros';

describe('Filtrado y búsqueda de publicaciones (RF04, RF05)', () => {
  it('sin criterios devuelve todas, ordenadas por fecha descendente', () => {
    const r = filtrarPublicaciones(PUBLICACIONES, {});
    expect(r.length).toBe(PUBLICACIONES.length);
    expect(r[0].fechaEvento >= r[r.length - 1].fechaEvento).toBe(true);
  });

  it('filtra por tipo', () => {
    const r = filtrarPublicaciones(PUBLICACIONES, { tipo: 'encontrado' });
    expect(r.length).toBeGreaterThan(0);
    expect(r.every((p) => p.tipo === 'encontrado')).toBe(true);
  });

  it('filtra por categoría y lugar', () => {
    const r = filtrarPublicaciones(PUBLICACIONES, { categoriaId: 5, lugarId: 3 });
    expect(r.map((p) => p.id).sort()).toEqual([1, 2]);
  });

  it('filtra por rango de fechas (inclusive)', () => {
    const r = filtrarPublicaciones(PUBLICACIONES, { desde: '2026-11-26', hasta: '2026-11-28' });
    expect(r.every((p) => p.fechaEvento >= '2026-11-26' && p.fechaEvento <= '2026-11-28')).toBe(true);
    expect(r.length).toBe(3);
  });

  it('busca por palabras clave sin importar mayúsculas ni tildes', () => {
    const r = filtrarPublicaciones(PUBLICACIONES, { q: 'CALCULADORA casio' });
    expect(r.map((p) => p.id).sort()).toEqual([3, 4]);
    expect(filtrarPublicaciones(PUBLICACIONES, { q: 'CALCULO' }).map((p) => p.id).sort()).toEqual([1, 8]); // sin tilde
    expect(filtrarPublicaciones(PUBLICACIONES, { q: 'carnet' }).map((p) => p.id)).toEqual([6]);
  });

  it('combina criterios', () => {
    const r = filtrarPublicaciones(PUBLICACIONES, { tipo: 'perdido', q: 'mochila' });
    expect(r.map((p) => p.id)).toEqual([1]);
  });
});
