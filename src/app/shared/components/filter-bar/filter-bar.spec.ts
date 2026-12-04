import { TestBed } from '@angular/core/testing';
import { FILTRO_VACIO, FiltroPublicaciones } from '../../../core/models/models';
import { FilterBar } from './filter-bar';

describe('FilterBar', () => {
  async function crear() {
    const f = TestBed.createComponent(FilterBar);
    const emitidos: FiltroPublicaciones[] = [];
    f.componentInstance.cambio.subscribe((v) => emitidos.push(v));
    await f.whenStable();
    const raiz = (f.nativeElement as HTMLElement).shadowRoot!;
    const escribir = async (id: string, valor: string) => {
      const el = raiz.querySelector<HTMLInputElement>(`#${id}`)!;
      el.value = valor;
      el.dispatchEvent(new Event('input'));
      await f.whenStable();
    };
    return { f, raiz, emitidos, escribir };
  }

  it('usa Shadow DOM y emite el filtro al escribir', async () => {
    const { raiz, emitidos, escribir } = await crear();
    expect(raiz).not.toBeNull();
    await escribir('q', 'mochila');
    expect(emitidos.at(-1)!.q).toBe('mochila');
  });

  it('con un rango de fechas inválido muestra el error y no emite', async () => {
    const { raiz, emitidos, escribir } = await crear();
    await escribir('desde', '2026-12-10');
    const antes = emitidos.length;
    await escribir('hasta', '2026-12-01');
    expect(emitidos.length).toBe(antes);
    expect(raiz.querySelector('#rango-error')!.textContent).toContain('no puede ser posterior');
    expect(raiz.querySelector('#hasta')!.getAttribute('aria-invalid')).toBe('true');
  });

  it('muestra el valor recibido sin volver a emitirlo', async () => {
    const { f, raiz, emitidos } = await crear();
    f.componentRef.setInput('valor', { ...FILTRO_VACIO, q: 'libro', categoriaId: 6 });
    await f.whenStable();
    expect(raiz.querySelector<HTMLInputElement>('#q')!.value).toBe('libro');
    expect(raiz.querySelector('.cuenta')!.textContent).toContain('1');
    expect(emitidos).toEqual([]);
  });

  it('limpiar vuelve al filtro vacío', async () => {
    const { f, emitidos, escribir } = await crear();
    await escribir('q', 'llaves');
    f.componentInstance.limpiar();
    expect(emitidos.at(-1)!.q).toBe('');
  });
});
