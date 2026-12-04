import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { afterEach, vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ToastService } from '../../core/services/toast.service';
import { simularDialogo } from '../../shared/testing/dialogo';
import { Publicar } from './publicar';

registerLocaleData(localeEs);

describe('Publicar', () => {
  afterEach(() => vi.restoreAllMocks());

  async function crear(correo: string, id?: string, antes?: () => void) {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const auth = TestBed.inject(AuthService);
    antes?.();
    auth.login(`${correo}@espe.edu.ec`, 'Demo2026*');
    const f = TestBed.createComponent(Publicar);
    f.componentRef.setInput('id', id);
    await f.whenStable();
    const ir = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    return { f, el: f.nativeElement as HTMLElement, ir };
  }

  it('editar precarga los datos, incluida la respuesta privada, y guarda', async () => {
    const { f, el, ir } = await crear('carlos.vera', '2');
    const raiz = el.querySelector('app-publicacion-form')!.shadowRoot!;
    const continuar = async () => {
      raiz.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
      await f.whenStable();
    };
    await continuar();
    const valor = (s: string) => raiz.querySelector<HTMLInputElement>(s)!;
    expect(valor('#respuestaVerificacion').value).toBe('un dinosaurio verde');
    valor('#titulo').value = 'Mochila negra Totto';
    valor('#titulo').dispatchEvent(new Event('input'));
    await continuar();
    await continuar();
    expect(TestBed.inject(PublicacionesService).obtener(2)!.titulo).toBe('Mochila negra Totto');
    expect(ir).toHaveBeenCalledWith('/objeto/2');
  });

  it('no deja editar una publicación ajena ni una con reclamos en curso', async () => {
    const ajena = await crear('andrea.morales', '2');
    expect(ajena.el.querySelector('app-publicacion-form')).toBeNull();
    expect(ajena.el.textContent).toContain('Solo el autor');

    TestBed.resetTestingModule();
    const conReclamo = await crear('carlos.vera', '2', () => {
      TestBed.inject(AuthService).login('andrea.morales@espe.edu.ec', 'Demo2026*');
      TestBed.inject(CasosService).reclamar(2, 'un dinosaurio');
    });
    expect(conReclamo.el.textContent).toContain('reclamos en curso');
  });

  function llenarYPublicar(el: HTMLElement, f: { whenStable(): Promise<unknown> }) {
    const raiz = el.querySelector('app-publicacion-form')!.shadowRoot!;
    const escribir = (id: string, v: string) => {
      const i = raiz.querySelector<HTMLInputElement>(`#${id}`)!;
      i.value = v;
      i.dispatchEvent(new Event('input'));
    };
    const elegir = (id: string) => {
      const s = raiz.querySelector<HTMLSelectElement>(`#${id}`)!;
      s.selectedIndex = 1;
      s.dispatchEvent(new Event('change'));
    };
    const continuar = async () => {
      raiz.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
      await f.whenStable();
    };
    return { escribir, elegir, continuar };
  }

  it('si localStorage falla muestra el error en lugar de "¡Publicado!"', async () => {
    const { f, el } = await crear('andrea.morales');
    const { escribir, elegir, continuar } = llenarYPublicar(el, f);
    const radio = el.querySelector('app-publicacion-form')!.shadowRoot!.querySelector<HTMLInputElement>('input[value=perdido]')!;
    radio.click();
    elegir('categoriaId');
    elegir('lugarId');
    escribir('fechaEvento', '2026-01-10');
    await continuar();
    escribir('titulo', 'Termo plateado');
    escribir('descripcion', 'Termo plateado de medio litro');
    await continuar();

    // Solo falla la clave de publicaciones: las siguientes se guardan bien, como con la cuota llena
    const original = Storage.prototype.setItem;
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, k, v) {
      if (k.endsWith('publicaciones')) throw new DOMException('cuota', 'QuotaExceededError');
      original.call(this, k, v);
    });
    await continuar();
    const mensajes = TestBed.inject(ToastService).mensajes();
    expect(mensajes.map((m) => m.tipo)).toEqual(['error']);
    expect(mensajes[0].texto).toContain('no pudo guardar');
    expect(mensajes[0].texto).not.toContain('¡Publicado!');
  });

  it('pregunta antes de salir con datos sin guardar y no pregunta si no hay cambios', async () => {
    simularDialogo();
    const { f, el } = await crear('andrea.morales');
    expect(await f.componentInstance.puedeSalir()).toBe(true);

    llenarYPublicar(el, f).elegir('categoriaId');
    const boton = async (texto: string) => {
      await f.whenStable();
      [...el.querySelectorAll<HTMLButtonElement>('dialog button')].find((b) => b.textContent!.includes(texto))!.click();
    };
    const quedarse = f.componentInstance.puedeSalir();
    await boton('Seguir editando');
    expect(await quedarse).toBe(false);
    const salir = f.componentInstance.puedeSalir();
    await boton('Salir sin guardar');
    expect(await salir).toBe(true);
  });
});
