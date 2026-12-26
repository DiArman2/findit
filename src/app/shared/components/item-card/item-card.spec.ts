import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { LOCALE_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PUBLICACIONES } from '../../../core/data/mock-data';
import { ItemCard } from './item-card';

registerLocaleData(localeEs);

describe('ItemCard', () => {
  async function crear(inputs: Record<string, unknown> = {}) {
    TestBed.configureTestingModule({ providers: [provideRouter([]), { provide: LOCALE_ID, useValue: 'es' }] });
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
    expect(raiz.querySelector('.metadatos')!.textContent!.replace(/\s+/g, ' ').trim()).toBe(
      'Biblioteca · 29 nov.',
    );
    expect(raiz.querySelector('time')!.dateTime).toBe('2026-11-29');
    expect(raiz.querySelector('article')!.classList).toContain('oscura');
  });

  it('nunca muestra la respuesta privada de verificación', async () => {
    const { raiz } = await crear();
    expect(raiz.innerHTML).not.toContain('dinosaurio');
  });

  it('usa la presentación de gestión clara también para un hallazgo', async () => {
    const { raiz } = await crear({ modoGestion: true, mostrarEstado: true });
    const tarjeta = raiz.querySelector('article')!;
    expect(tarjeta.classList).toContain('gestion');
    expect(tarjeta.classList).not.toContain('oscura');
    expect(raiz.querySelector('.tipo')!.shadowRoot!.textContent).toContain('Encontrado');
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
