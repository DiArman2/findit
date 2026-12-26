import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { ContactosService } from '../../core/services/contactos.service';
import { CasosService } from '../../core/services/casos.service';
import { AuthService } from '../../core/services/auth.service';
import { Mensajes } from './mensajes';

describe('Bandeja de mensajes', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  it('muestra y responde contactos recibidos, los acepta y enlaza al caso con el rol correcto', async () => {
    const auth = TestBed.inject(AuthService);
    const contactos = TestBed.inject(ContactosService);
    auth.login('carlos.vera@espe.edu.ec', 'Demo2026*');
    contactos.iniciar(1, 'Encontré tu mochila negra');
    auth.login('andrea.morales@espe.edu.ec', 'Demo2026*');
    const f = TestBed.createComponent(Mensajes);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Encontré tu mochila negra');
    expect(el.querySelector('.estado')!.textContent).toContain('Contacto pendiente');
    expect(el.textContent).not.toContain('Cancelar solicitud');
    expect(el.querySelector('a.objeto')!.getAttribute('href')).toBe('/objeto/1');
    const textarea = el.querySelector('textarea')!;
    textarea.value = 'Tiene un dinosaurio verde';
    textarea.dispatchEvent(new Event('input'));
    el.querySelector<HTMLButtonElement>('form button')!.click();
    await f.whenStable();
    expect(contactos.mios()[0].mensajes).toHaveLength(2);
    expect(el.querySelector('.burbuja--propia')!.textContent).toContain('Tiene un dinosaurio verde');
    expect(el.querySelector('.burbuja:not(.burbuja--propia)')!.textContent).toContain(
      'Encontré tu mochila negra',
    );
    [...el.querySelectorAll<HTMLButtonElement>('button')]
      .find((x) => x.textContent!.includes('Aceptar contacto'))!
      .click();
    await f.whenStable();
    const casos = TestBed.inject(CasosService).mios();
    expect(casos).toHaveLength(1);
    expect(el.querySelector('.estado')!.textContent).toContain('Contacto aceptado');
    expect(el.querySelector('.estado-caso app-status-badge')!.shadowRoot!.textContent).toContain(
      'Esperando respuesta',
    );
    expect(el.textContent).toContain('Quien encontró el objeto debe revisar tu verificación.');
    expect(el.querySelector<HTMLAnchorElement>('a[href*="tab=reclamos"]')?.getAttribute('href')).toBe(
      `/mi-espacio?tab=reclamos#caso-${casos[0].id}`,
    );
    expect(el.textContent).not.toContain('carlos.vera@espe.edu.ec');
    expect(el.textContent).not.toContain('0987654321');
    auth.login('admin@espe.edu.ec', 'Demo2026*');
    await f.whenStable();
    expect(el.textContent).not.toContain('Encontré tu mochila negra');
  });

  it('muestra un solo hilo, conserva su borrador y permite volver a la lista', async () => {
    const auth = TestBed.inject(AuthService);
    const contactos = TestBed.inject(ContactosService);
    auth.login('carlos.vera@espe.edu.ec', 'Demo2026*');
    const primero = contactos.iniciar(1, 'Mensaje de Carlos');
    auth.login('maria.cedeno@espe.edu.ec', 'Demo2026*');
    contactos.iniciar(1, 'Mensaje de María');
    auth.login('andrea.morales@espe.edu.ec', 'Demo2026*');

    const f = TestBed.createComponent(Mensajes);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const [carlos, maria] = [...el.querySelectorAll<HTMLButtonElement>('.fila')].sort((a, b) =>
      a.textContent!.localeCompare(b.textContent!),
    );
    expect(el.querySelectorAll('form.redactar')).toHaveLength(1);
    expect(el.querySelector('.bandeja--abierta')).toBeNull();

    f.componentRef.setInput('contacto', String(primero.id));
    await f.whenStable();
    expect(el.querySelector('.bandeja--abierta .hilo .contenido')!.textContent).toBe('Mensaje de Carlos');
    const campo = () => el.querySelector<HTMLTextAreaElement>('textarea')!;
    campo().value = 'Borrador para Carlos';
    campo().dispatchEvent(new Event('input'));
    await f.whenStable();

    maria.click();
    await f.whenStable();
    expect(el.querySelector('.hilo .contenido')!.textContent).toBe('Mensaje de María');
    expect(campo().value).toBe('');

    carlos.click();
    await f.whenStable();
    expect(campo().value).toBe('Borrador para Carlos');
    el.querySelector<HTMLButtonElement>('.volver-lista')!.click();
    await f.whenStable();
    expect(el.querySelector('.bandeja--abierta')).toBeNull();
  });

  it('permite cancelar la propia solicitud pendiente y conserva su historial', async () => {
    const auth = TestBed.inject(AuthService);
    const contactos = TestBed.inject(ContactosService);
    auth.login('carlos.vera@espe.edu.ec', 'Demo2026*');
    contactos.iniciar(1, 'Encontré tu mochila');

    const f = TestBed.createComponent(Mensajes);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.textContent).toContain('Esperando respuesta');
    expect(el.textContent).not.toContain('Aceptar contacto');
    [...el.querySelectorAll<HTMLButtonElement>('button')]
      .find((boton) => boton.textContent!.includes('Cancelar solicitud'))!
      .click();
    await f.whenStable();
    expect(el.textContent).toContain('Contacto cerrado');
    expect(el.querySelector('.hilo .contenido')!.textContent).toBe('Encontré tu mochila');
    expect(el.querySelector('textarea')).toBeNull();
  });
});
