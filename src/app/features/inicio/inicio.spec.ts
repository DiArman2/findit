import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { Inicio } from './inicio';

registerLocaleData(localeEs);

describe('Inicio', () => {
  async function crear(url = '/') {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '', component: Inicio }, { path: 'otra', children: [] }])],
    });
    const h = await RouterTestingHarness.create(url);
    const f = h.fixture;
    const el = f.nativeElement as HTMLElement;
    await f.whenStable();
    const buscar = async (texto: string) => {
      const q = el.querySelector<HTMLInputElement>('#buscar-objetos')!;
      q.value = texto;
      q.dispatchEvent(new Event('input'));
      await f.whenStable();
    };
    return { f, el, buscar, tarjetas: () => el.querySelectorAll('app-item-card').length };
  }

  it('pagina las publicaciones activas y no muestra las resueltas', async () => {
    const { f, el, tarjetas } = await crear();
    expect(tarjetas()).toBe(6);
    el.querySelector<HTMLButtonElement>('[aria-label="Página 2"]')!.click();
    await f.whenStable();
    expect(tarjetas()).toBe(3);
  });

  it('ajusta el tamaño de página a las columnas disponibles al cambiar el ancho', async () => {
    let columnas = 5;
    let redimensionar!: () => void;
    const leerEstilos = window.getComputedStyle.bind(window);
    const estilos = vi.spyOn(window, 'getComputedStyle').mockImplementation((elemento) =>
      elemento.classList.contains('cuadricula')
        ? { gridTemplateColumns: Array(columnas).fill('320px').join(' ') } as CSSStyleDeclaration
        : leerEstilos(elemento),
    );
    vi.stubGlobal('ResizeObserver', class {
      constructor(ajustar: () => void) { redimensionar = ajustar; }
      observe(): void {}
      disconnect(): void {}
    });
    try {
      const { f, el, tarjetas } = await crear();
      expect(tarjetas()).toBe(9);
      expect(el.querySelector('[aria-label="Paginación"]')).toBeNull();

      columnas = 4;
      redimensionar();
      await f.whenStable();
      expect(tarjetas()).toBe(8);
      expect(el.querySelector('[aria-label="Página 2"]')).not.toBeNull();

      columnas = 3;
      redimensionar();
      await f.whenStable();
      expect(tarjetas()).toBe(6);
    } finally {
      estilos.mockRestore();
      vi.unstubAllGlobals();
    }
  });

  it('guarda los filtros en la URL y los recupera al volver', async () => {
    const { f, el, buscar, tarjetas } = await crear();
    await buscar('mochila');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/?q=mochila');
    const verResultados = el.querySelector<HTMLButtonElement>('.busqueda button[type=submit]')!;
    expect(verResultados.textContent).toContain('Ver 2 resultados');
    verResultados.click();
    expect(document.activeElement?.id).toBe('titulo-explorar');
    await router.navigateByUrl('/otra');
    await router.navigateByUrl('/?q=mochila');
    await f.whenStable();
    expect(tarjetas()).toBe(2);
    expect(el.querySelector<HTMLInputElement>('#buscar-objetos')!.value).toBe('mochila');
    expect(el.querySelector('app-filter-bar')!.shadowRoot!.querySelector('#q')).toBeNull();
  });

  it('combina la búsqueda del hero con el tipo de publicación', async () => {
    const { f, el, buscar, tarjetas } = await crear('/#explorar');
    const encontrados = el
      .querySelector('app-filter-bar')!
      .shadowRoot!.querySelectorAll<HTMLInputElement>('input[type="radio"]')[2];
    encontrados.click();
    await f.whenStable();
    await buscar('mochila');
    expect(tarjetas()).toBe(1);
    expect(TestBed.inject(Router).url).toContain('tipo=encontrado');
  });

  it('abre la página indicada en la URL y limita las que no existen', async () => {
    expect((await crear('/?pagina=2')).tarjetas()).toBe(3);
    TestBed.resetTestingModule();
    expect((await crear('/?pagina=99')).tarjetas()).toBe(3);
  });

  it('busca desde la página 2 volviendo a la 1, y sin resultados permite limpiar', async () => {
    const { f, el, buscar, tarjetas } = await crear();
    el.querySelector<HTMLButtonElement>('[aria-label="Página 2"]')!.click();
    await buscar('mochila');
    expect(tarjetas()).toBe(2);
    await buscar('paracaídas');
    expect(el.querySelector('.busqueda button[type=submit]')!.textContent).toContain(
      'Ver búsqueda sin resultados',
    );
    const acciones = el.querySelectorAll<HTMLButtonElement>('app-empty-state button');
    expect([...acciones].map((boton) => boton.textContent!.trim())).toEqual(['Limpiar búsqueda']);
    acciones[0].click();
    await f.whenStable();
    expect(tarjetas()).toBe(6);
    expect(el.querySelector<HTMLInputElement>('#buscar-objetos')!.value).toBe('');
  });

  it('quita los filtros desde el estado vacío y conserva la consulta', async () => {
    const { f, el, tarjetas } = await crear('/?q=mochila&desde=2026-12-01');
    expect(tarjetas()).toBe(0);
    const acciones = el.querySelectorAll<HTMLButtonElement>('app-empty-state button');
    expect([...acciones].map((boton) => boton.textContent!.trim())).toEqual([
      'Quitar filtros',
      'Limpiar búsqueda',
    ]);
    acciones[0].click();
    await f.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?q=mochila');
    expect(el.querySelector<HTMLInputElement>('#buscar-objetos')!.value).toBe('mochila');
    expect(tarjetas()).toBe(2);
  });

  it('limpia la consulta desde el estado vacío y conserva los filtros', async () => {
    const { f, el, tarjetas } = await crear('/?q=paracaidas&tipo=encontrado');
    expect(tarjetas()).toBe(0);
    el.querySelectorAll<HTMLButtonElement>('app-empty-state button')[1].click();
    await f.whenStable();
    expect(TestBed.inject(Router).url).toBe('/?tipo=encontrado');
    expect(el.querySelector<HTMLInputElement>('#buscar-objetos')!.value).toBe('');
    expect(tarjetas()).toBeGreaterThan(0);
  });
});
