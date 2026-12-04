import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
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
      const q = el.querySelector('app-filter-bar')!.shadowRoot!.querySelector<HTMLInputElement>('#q')!;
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

  it('guarda los filtros en la URL y los recupera al volver', async () => {
    const { f, el, buscar, tarjetas } = await crear();
    await buscar('mochila');
    const router = TestBed.inject(Router);
    expect(router.url).toBe('/?q=mochila');
    await router.navigateByUrl('/otra');
    await router.navigateByUrl('/?q=mochila');
    await f.whenStable();
    expect(tarjetas()).toBe(2);
    expect(el.querySelector('app-filter-bar')!.shadowRoot!.querySelector<HTMLInputElement>('#q')!.value).toBe('mochila');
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
    el.querySelector<HTMLButtonElement>('app-empty-state button')!.click();
    await f.whenStable();
    expect(tarjetas()).toBe(6);
  });
});
