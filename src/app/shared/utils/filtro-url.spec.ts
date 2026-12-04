import { convertToParamMap } from '@angular/router';
import { FILTRO_VACIO } from '../../core/models/models';
import { filtroAUrl, filtroDeUrl } from './filtro-url';

describe('filtro ↔ URL', () => {
  it('conserva el filtro y la página al ir y volver', () => {
    const f = { q: 'llaves', tipo: 'encontrado' as const, categoriaId: 4, lugarId: 6, desde: '2026-11-01', hasta: '2026-12-01' };
    expect(filtroDeUrl(convertToParamMap(filtroAUrl(f, 2)))).toEqual({ filtro: f, pagina: 2 });
  });

  it('ignora valores no válidos', () => {
    const p = convertToParamMap({ tipo: 'x', categoria: 'abc', lugar: '-1', desde: 'ayer', pagina: '0' });
    expect(filtroDeUrl(p)).toEqual({ filtro: FILTRO_VACIO, pagina: 1 });
    const rango = convertToParamMap({ desde: '2026-12-10', hasta: '2026-12-01' });
    expect(filtroDeUrl(rango).filtro).toEqual(FILTRO_VACIO);
  });
});
