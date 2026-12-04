import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { PUBLICACIONES } from '../../../core/data/mock-data';
import { MatchCard } from './match-card';

registerLocaleData(localeEs);

describe('MatchCard', () => {
  it('muestra el porcentaje, enlaza a la comparación y emite descartar', async () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(MatchCard);
    f.componentRef.setInput('vista', {
      publicacion: PUBLICACIONES[1],
      coincidencia: { id: 1, puntaje: 0.82, desglose: { categoria: 1, lugar: 1, fecha: 0.9, texto: 0.2 } },
    });
    f.componentRef.setInput('comparar', { objeto: 2, con: 1 });
    f.componentRef.setInput('descartable', true);
    let veces = 0;
    f.componentInstance.descartar.subscribe(() => veces++);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('svg[role=img]')!.getAttribute('aria-label')).toContain('82 %');
    expect(el.querySelector('a.btn')!.getAttribute('href')).toBe('/objeto/2?con=1');
    el.querySelector<HTMLButtonElement>('button')!.click();
    expect(veces).toBe(1);
  });
});
