import { TestBed } from '@angular/core/testing';
import { CATEGORIAS } from '../../../core/data/mock-data';
import { Icon } from './icon';

describe('Icon', () => {
  async function crear(nombre: string, etiqueta = '') {
    const f = TestBed.createComponent(Icon);
    f.componentRef.setInput('nombre', nombre);
    f.componentRef.setInput('etiqueta', etiqueta);
    await f.whenStable();
    return (f.nativeElement as HTMLElement).querySelector('svg')!;
  }

  it('es decorativo sin etiqueta y anunciable con ella', async () => {
    expect((await crear('buscar')).getAttribute('aria-hidden')).toBe('true');
    const svg = await crear('buscar', 'Buscar');
    expect(svg.getAttribute('role')).toBe('img');
    expect(svg.getAttribute('aria-label')).toBe('Buscar');
  });

  it('tiene un dibujo propio para cada categoría del catálogo', async () => {
    const generico = (await crear('no-existe')).innerHTML;
    for (const c of CATEGORIAS) expect((await crear(c.icono)).innerHTML).not.toBe(generico);
  });
});
