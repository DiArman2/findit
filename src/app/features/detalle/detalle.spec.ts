import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { ContactosService } from '../../core/services/contactos.service';
import { Router, provideRouter } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { ToastService } from '../../core/services/toast.service';
import { Detalle } from './detalle';

registerLocaleData(localeEs);
const SECRETO = 'dinosaurio';

describe('Detalle y reclamo', () => {
  function entrar(nombre: string) {
    TestBed.inject(AuthService).login(`${nombre}@espe.edu.ec`, 'Demo2026*');
  }

  async function crear(usuario?: string, id = '2') {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    if (usuario) entrar(usuario);
    const f = TestBed.createComponent(Detalle);
    f.componentRef.setInput('id', id);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const enviar = async (texto: string) => {
      const t = el.querySelector<HTMLTextAreaElement>('#respuesta')!;
      t.value = texto;
      t.dispatchEvent(new Event('input'));
      el.querySelector<HTMLButtonElement>('form button[type=submit]')!.click();
      await f.whenStable();
    };
    return { f, el, enviar };
  }

  it('visitante: ve la pregunta y "Contactar al autor" lo lleva a login con retorno', async () => {
    const { el } = await crear();
    expect(el.textContent).toContain('¿Qué figura tiene el llavero?');
    expect(el.innerHTML).not.toContain(SECRETO);
    expect(el.querySelector('form')).toBeNull();
    const enlace = [...el.querySelectorAll('a')].find((a) =>
      a.textContent!.includes('Contactar al autor'),
    )!;
    expect(enlace.getAttribute('href')).toBe('/login?volver=%2Fobjeto%2F2');
  });

  it('valida el mensaje y crea un contacto privado sin crear un caso', async () => {
    const { el, enviar } = await crear('andrea.morales');
    await enviar(' ');
    expect(el.querySelector('#respuesta')!.getAttribute('aria-invalid')).toBe('true');
    await enviar('un llavero de reptil');
    expect(TestBed.inject(ContactosService).mios()).toHaveLength(1);
    expect(TestBed.inject(CasosService).miReclamoSobre(2)).toBeUndefined();
    expect(el.textContent).toContain('Ya tienes un contacto en curso');
    expect(TestBed.inject(ToastService).mensajes()[0].texto).toContain(
      'Solicitud enviada. Puedes seguirla en Mi espacio → Mensajes.',
    );
    expect(TestBed.inject(ToastService).mensajes()[0].texto).toContain(
      'cuando quien encontró el objeto verifica y acepta el reclamo',
    );
    expect(el.innerHTML).not.toContain(SECRETO);
  });

  it('la respuesta correcta solo la ve quien encontró, que no puede reclamar lo suyo', async () => {
    const { el } = await crear('carlos.vera');
    expect(el.querySelector('.privada')!.textContent).toContain(SECRETO);
    expect(el.querySelector('form')).toBeNull();
  });

  it('el admin no ve la respuesta correcta aquí, ni con un reporte pendiente, ni puede reclamar', async () => {
    const { f, el } = await crear('admin');
    const comprobar = () => {
      expect(el.textContent).toContain('¿Qué figura tiene el llavero?');
      expect(el.innerHTML).not.toContain(SECRETO);
      expect(el.querySelector('form')).toBeNull();
    };
    comprobar();

    const casos = TestBed.inject(CasosService);
    entrar('andrea.morales');
    const caso = casos.reclamar(2, 'un reptil');
    entrar('carlos.vera');
    casos.aceptar(caso.id);
    casos.reportar(caso.id, 'No llega a la cita acordada');
    entrar('admin');
    await f.whenStable();
    expect(casos.reportados().length).toBe(1);
    comprobar();
  });

  it('compara con mi reporte resaltando palabras; a un tercero no se la muestra', async () => {
    const { el } = await crear('andrea.morales');
    const marcas = [...el.querySelectorAll('app-comparacion mark')].map((m) =>
      m.textContent!.toLowerCase(),
    );
    expect(marcas).toContain('mochila');
    expect(
      el.querySelector('app-comparacion app-score-ring svg')!.getAttribute('aria-label'),
    ).toMatch(/\d+ % de coincidencia/);
    expect((await crear('maria.cedeno')).el.querySelector('app-comparacion')).toBeNull();
  });

  it('el autor ve sus coincidencias con tarjeta, anillo y desglose', async () => {
    const { el } = await crear('andrea.morales', '1');
    const li = el.querySelector('.coincidencias li')!;
    expect(li.querySelector('app-item-card')).not.toBeNull();
    expect(li.querySelector('app-score-ring')).not.toBeNull();
    expect(li.querySelector('app-match-breakdown')).not.toBeNull();
  });

  it('avisa si el objeto no existe', async () => {
    expect((await crear(undefined, '999')).el.textContent).toContain('ya no está disponible');
  });
});
