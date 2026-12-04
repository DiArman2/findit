import { LUGARES } from '../data/mock-data';
import { Publicacion } from '../models/models';
import { buscarCoincidencias, calcularCoincidencia, diasEntre, puntajeLugar, similitudTexto } from './matching';

const base: Publicacion = {
  id: 1,
  tipo: 'perdido',
  usuarioId: 1,
  categoriaId: 5,
  lugarId: 3,
  titulo: 'Mochila negra',
  descripcion: 'Mochila negra con llavero',
  fechaEvento: '2026-11-20',
  estado: 'activa',
  creadoEn: '2026-11-20T10:00:00',
};
const pub = (cambios: Partial<Publicacion>): Publicacion => ({ ...base, ...cambios });

describe('Motor de coincidencias (RF07)', () => {
  it('calcula la similitud de texto ignorando mayúsculas, tildes y palabras vacías', () => {
    expect(similitudTexto('Mochila NEGRA', 'mochila negra')).toBe(1);
    expect(similitudTexto('Cámara roja', 'camara roja')).toBe(1);
    expect(similitudTexto('mochila negra', 'llaves rojas')).toBe(0);
  });

  it('puntúa el lugar: 1 igual, 0.5 cercano, 0 otro', () => {
    expect(puntajeLugar(1, 1, LUGARES)).toBe(1);
    expect(puntajeLugar(1, 2, LUGARES)).toBe(0.5); // Bloque A y Bloque B son cercanos
    expect(puntajeLugar(1, 6, LUGARES)).toBe(0);
  });

  it('calcula la diferencia de días', () => {
    expect(diasEntre('2026-11-20', '2026-11-25')).toBe(5);
    expect(diasEntre('2026-11-25', '2026-11-20')).toBe(5);
  });

  it('da 100 % cuando todo coincide', () => {
    const c = calcularCoincidencia(base, pub({ id: 2, tipo: 'encontrado' }), LUGARES);
    expect(c?.puntaje).toBe(1);
  });

  it('descarta candidatos del mismo tipo, otra categoría, fuera de ±15 días o inactivos', () => {
    expect(calcularCoincidencia(base, pub({ id: 2 }), LUGARES)).toBeNull();
    expect(calcularCoincidencia(base, pub({ id: 2, tipo: 'encontrado', categoriaId: 1 }), LUGARES)).toBeNull();
    expect(calcularCoincidencia(base, pub({ id: 2, tipo: 'encontrado', fechaEvento: '2026-12-20' }), LUGARES)).toBeNull();
    expect(calcularCoincidencia(base, pub({ id: 2, tipo: 'encontrado', estado: 'archivada' }), LUGARES)).toBeNull();
  });

  it('aplica la fórmula ponderada 0.35·cat + 0.25·lugar + 0.20·fecha + 0.20·texto', () => {
    // Lugar distinto (0), 3 días de diferencia (fecha 0.8), texto distinto (0)
    const c = calcularCoincidencia(
      base,
      pub({ id: 2, tipo: 'encontrado', lugarId: 6, fechaEvento: '2026-11-23', titulo: 'Bolso', descripcion: 'Bolso azul' }),
      LUGARES,
    );
    expect(c?.puntaje).toBeCloseTo(0.35 + 0.2 * 0.8, 2);
  });

  it('filtra por umbral y ordena de mayor a menor', () => {
    const candidatos = [
      pub({ id: 2, tipo: 'encontrado', lugarId: 6, titulo: 'Bolso', descripcion: 'Bolso azul' }), // < 0.6
      pub({ id: 3, tipo: 'encontrado', lugarId: 8 }), // biblioteca-auditorio cercanos
      pub({ id: 4, tipo: 'encontrado' }), // 1.0
    ];
    const r = buscarCoincidencias(base, candidatos, LUGARES);
    expect(r.map((x) => x.publicacion.id)).toEqual([4, 3]);
  });

  it('no sugiere si las descripciones no comparten ninguna palabra, aunque categoría y lugar coincidan', () => {
    const calculadora = pub({ id: 10, categoriaId: 2, lugarId: 7, titulo: 'Calculadora Casio', descripcion: 'Calculadora científica gris' });
    const audifonos = pub({ id: 11, tipo: 'encontrado', categoriaId: 2, lugarId: 7, titulo: 'Audífonos negros', descripcion: 'Estuche de audífonos inalámbricos' });
    const calculo = calcularCoincidencia(calculadora, audifonos, LUGARES)!;
    expect(calculo.puntaje).toBeGreaterThanOrEqual(0.6); // el puntaje solo no lo evita
    expect(buscarCoincidencias(calculadora, [audifonos], LUGARES)).toEqual([]);
  });
});
