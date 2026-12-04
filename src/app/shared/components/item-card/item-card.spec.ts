import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PUBLICACIONES } from '../../../core/data/mock-data';
import { ItemCard } from './item-card';

registerLocaleData(localeEs);

describe('ItemCard', () => {
  async function crear(inputs: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(ItemCard);
    f.componentRef.setInput('pub', PUBLICACIONES[1]);
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    await f.whenStable();
    return { f, raiz: (f.nativeElement as HTMLElement).shadowRoot! };
  }

  it('usa Shadow DOM y muestra los datos con enlace al detalle', async () => {
    const { raiz } = await crear();
    expect(raiz).not.toBeNull();
    expect(raiz.querySelector('a')!.getAttribute('href')).toBe('/objeto/2');
    expect(raiz.textContent).toContain('Biblioteca');
    expect(raiz.textContent).toContain('29/11/2026');
    expect(raiz.querySelector('article')!.classList).toContain('oscura');
  });

  it('nunca muestra la respuesta privada de verificación', async () => {
    const { raiz } = await crear();
    expect(raiz.innerHTML).not.toContain('dinosaurio');
  });

  it('deshabilita una acción con motivo y lo explica', async () => {
    const { raiz } = await crear({ acciones: [{ id: 'editar', texto: 'Editar', icono: 'editar', motivo: 'Hay reclamos.' }] });
    const b = raiz.querySelector('button')!;
    expect(b.disabled).toBe(true);
    expect(raiz.querySelector('#' + b.getAttribute('aria-describedby'))!.textContent).toContain('Hay reclamos.');
  });

  it('emite el id de la acción pulsada', async () => {
    const { f, raiz } = await crear({ acciones: [{ id: 'editar', texto: 'Editar', icono: 'editar' }] });
    const emitidas: string[] = [];
    f.componentInstance.accion.subscribe((a) => emitidas.push(a));
    raiz.querySelector('button')!.click();
    expect(emitidas).toEqual(['editar']);
  });
});
