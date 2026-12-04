import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { CASOS } from '../../../core/data/mock-data';
import { CasoEstado } from './caso-estado';

registerLocaleData(localeEs);

describe('CasoEstado', () => {
  it('muestra el resultado y solo muestra contacto si lo recibe', async () => {
    const f = TestBed.createComponent(CasoEstado);
    f.componentRef.setInput('caso', CASOS[0]);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('app-status-badge')!.shadowRoot!.textContent).toContain('Objeto recibido');
    expect(el.querySelector('.contacto')).toBeNull();
    f.componentRef.setInput('contacto', { nombre: 'Carlos', correo: 'c@espe.edu.ec' });
    await f.whenStable();
    expect(el.querySelector('.contacto a')!.getAttribute('href')).toBe('mailto:c@espe.edu.ec');
  });
});
