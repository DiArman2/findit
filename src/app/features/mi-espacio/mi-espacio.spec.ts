import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { vi } from 'vitest';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ToastService } from '../../core/services/toast.service';
import { simularDialogo } from '../../shared/testing/dialogo';
import { Detalle } from '../detalle/detalle';
import { MiEspacio } from './mi-espacio';

registerLocaleData(localeEs);

type Nombre = 'andrea.morales' | 'carlos.vera' | 'maria.cedeno' | 'admin';
const CONTACTOS = [
  'carlos.vera@espe.edu.ec',
  '0987654321',
  'andrea.morales@espe.edu.ec',
  '0991234567',
];
const SECRETO = 'dinosaurio verde';

describe('Mi espacio', () => {
  beforeEach(() => {
    localStorage.clear();
    simularDialogo();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });
  afterEach(() => vi.restoreAllMocks());

  const entrar = (u: Nombre) => TestBed.inject(AuthService).login(`${u}@espe.edu.ec`, 'Demo2026*');

  /** Abre una pestaña como la persona indicada. */
  async function abrir(u: Nombre, tab?: string) {
    entrar(u);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const f = TestBed.createComponent(MiEspacio);
    f.componentRef.setInput('tab', tab);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const pulsar = async (texto: string) => {
      const sombras = [...el.querySelectorAll('app-item-card')].map((c) => c.shadowRoot!);
      const boton = [el, ...sombras]
        .flatMap((r) => [...r.querySelectorAll<HTMLButtonElement>('button')])
        .find((b) => b.textContent!.trim().includes(texto));
      if (!boton) throw new Error(`No hay botón "${texto}"`);
      boton.click();
      await f.whenStable();
      await Promise.resolve();
      await f.whenStable();
    };
    const contador = (id: string) =>
      el.querySelector(`#tab-${id} .cuenta`)?.firstChild?.textContent?.trim();
    const cerrar = () => f.destroy();
    return { f, el, pulsar, contador, cerrar };
  }

  async function reclamar(u: Nombre, respuesta: string) {
    entrar(u);
    TestBed.inject(CasosService).reclamar(2, respuesta);
  }

  const estado = (id: number) => TestBed.inject(PublicacionesService).obtener(id)!.estado;
  const ultimoToast = () => TestBed.inject(ToastService).mensajes().at(-1)!;

  it('flujo completo: reclamar → aceptar → entregar → recibir deja ambas publicaciones resueltas', async () => {
    await reclamar('andrea.morales', 'un dinosaurio');

    const carlos = await abrir('carlos.vera', 'recibidos');
    expect(carlos.contador('recibidos')).toBe('1');
    const texto = () => carlos.el.textContent!;
    expect(texto()).toContain('un dinosaurio');
    expect(texto()).toContain(SECRETO);
    expect(carlos.el.querySelector('app-score-ring svg')!.getAttribute('aria-label')).toBe(
      '50 % de parecido',
    );
    expect(texto()).not.toContain('andrea.morales@espe.edu.ec');
    await carlos.pulsar('Aceptar');
    await carlos.pulsar('Sí, aceptar');
    expect(texto()).toContain('andrea.morales@espe.edu.ec');
    expect(texto()).toContain('0991234567');
    await carlos.pulsar('Marcar como entregado');
    await carlos.pulsar('Sí, lo entregué');
    expect(texto()).toContain('Esperando que Andrea Morales confirme');
    carlos.cerrar();

    const andrea = await abrir('andrea.morales', 'reclamos');
    expect(andrea.el.textContent).toContain('carlos.vera@espe.edu.ec');
    expect(andrea.el.innerHTML).not.toContain(SECRETO);
    await andrea.pulsar('Confirmar que lo recibí');
    await andrea.pulsar('Sí, lo recibí');
    expect(estado(1)).toBe('resuelta');
    expect(estado(2)).toBe('resuelta');
    expect(
      andrea.el.querySelector('app-caso-estado app-status-badge')!.shadowRoot!.textContent,
    ).toContain('Objeto recibido');
    // Con el caso cerrado el contacto deja de mostrarse
    expect(andrea.el.querySelector('.contacto')).toBeNull();

    const h = TestBed.inject(CasosService).mios()[0].historial;
    expect(h.map((x) => x.estado)).toEqual(['abierto', 'confirmada', 'entregado', 'cerrado']);
    expect(h.map((x) => x.fecha)).toEqual([...h.map((x) => x.fecha)].sort());
  });

  it('rechazo con nota: quien reclama ve el motivo, sin contacto y sin poder reclamar otra vez', async () => {
    await reclamar('maria.cedeno', 'un gato');
    const carlos = await abrir('carlos.vera', 'recibidos');
    await carlos.pulsar('Rechazar');
    const nota = carlos.el.querySelector<HTMLTextAreaElement>('dialog textarea')!;
    nota.value = 'No es esa figura';
    nota.dispatchEvent(new Event('input'));
    await carlos.pulsar('Sí, rechazar');
    expect(estado(2)).toBe('activa');
    carlos.cerrar();

    const maria = await abrir('maria.cedeno', 'reclamos');
    const li = maria.el.querySelector('li')!;
    expect(li.querySelector('app-status-badge')!.shadowRoot!.textContent).toContain(
      'Reclamo rechazado',
    );
    expect(li.textContent).toContain('No es esa figura');
    expect(li.querySelector('.contacto')).toBeNull();
    expect(li.querySelector('button')).toBeNull();
    expect(() => TestBed.inject(CasosService).reclamar(2, 'otra')).toThrow();
  });

  it('nadie más ve el contacto: ni otro reclamante, ni el admin, ni un visitante', async () => {
    await reclamar('maria.cedeno', 'un gato');
    await reclamar('andrea.morales', 'un dinosaurio');
    entrar('carlos.vera');
    const casos = TestBed.inject(CasosService);
    const deAndrea = casos.recibidos().find((c) => c.reclamanteId === 2)!;
    casos.aceptar(deAndrea.id);

    for (const u of ['maria.cedeno', 'admin'] as const) {
      for (const tab of ['publicaciones', 'coincidencias', 'reclamos', 'recibidos', 'avisos']) {
        const v = await abrir(u, tab);
        for (const dato of CONTACTOS) expect(v.el.innerHTML).not.toContain(dato);
        expect(v.el.innerHTML).not.toContain(SECRETO);
        v.cerrar();
      }
      expect(casos.contactoContraparte(deAndrea.id)).toBeNull();
    }
    for (const u of ['maria.cedeno', 'admin', undefined] as const) {
      if (u) entrar(u);
      else TestBed.inject(AuthService).logout();
      const f = TestBed.createComponent(Detalle);
      f.componentRef.setInput('id', '2');
      await f.whenStable();
      for (const dato of CONTACTOS)
        expect((f.nativeElement as HTMLElement).innerHTML).not.toContain(dato);
      f.destroy();
    }
  });

  it('muestra el error del servicio si ya se confirmó a otra persona', async () => {
    await reclamar('maria.cedeno', 'un gato');
    await reclamar('andrea.morales', 'un dinosaurio');
    entrar('carlos.vera');
    const casos = TestBed.inject(CasosService);
    casos.aceptar(casos.recibidos().find((c) => c.reclamanteId === 2)!.id);
    const carlos = await abrir('carlos.vera', 'recibidos');
    await carlos.pulsar('Aceptar');
    await carlos.pulsar('Sí, aceptar');
    expect(ultimoToast()).toMatchObject({
      tipo: 'error',
      texto: 'Ya confirmaste a otra persona para este objeto.',
    });
  });

  it('reportar exige un motivo y deja el caso en revisión', async () => {
    await reclamar('andrea.morales', 'un dinosaurio');
    entrar('carlos.vera');
    const casos = TestBed.inject(CasosService);
    casos.aceptar(casos.recibidos()[0].id);
    const andrea = await abrir('andrea.morales', 'reclamos');
    await andrea.pulsar('Reportar problema');
    await andrea.pulsar('Enviar reporte');
    expect(casos.reportados().length).toBe(0);
    const motivo = andrea.el.querySelector<HTMLTextAreaElement>('dialog textarea')!;
    motivo.value = 'No responde a mis mensajes';
    motivo.dispatchEvent(new Event('input'));
    await andrea.pulsar('Enviar reporte');
    expect(casos.reportados().length).toBe(1);
    expect(andrea.el.textContent).toContain('Reporte en revisión');
  });

  it('mis publicaciones: deshabilita con motivo si hay reclamos y pide confirmar al eliminar', async () => {
    await reclamar('andrea.morales', 'un dinosaurio');
    const carlos = await abrir('carlos.vera', 'publicaciones');
    const tarjeta = (titulo: string) =>
      [...carlos.el.querySelectorAll('app-item-card')]
        .map((c) => c.shadowRoot!)
        .find((s) => s.textContent!.includes(titulo))!;
    const boton = (s: ShadowRoot, t: string) =>
      [...s.querySelectorAll<HTMLButtonElement>('button')].find((b) => b.textContent!.includes(t))!;
    const mochila = tarjeta('Mochila negra encontrada');
    for (const t of ['Editar', 'Archivar', 'Eliminar'])
      expect(boton(mochila, t).disabled).toBe(true);
    expect(mochila.querySelector('#motivo')!.textContent).toContain('Hay reclamos en curso');

    const libro = tarjeta('Libro de Cálculo');
    boton(libro, 'Archivar').click();
    await carlos.f.whenStable();
    expect(estado(8)).toBe('archivada');
    boton(tarjeta('Libro de Cálculo'), 'Reactivar').click();
    await carlos.f.whenStable();
    expect(estado(8)).toBe('pendiente');
    entrar('admin');
    TestBed.inject(PublicacionesService).aprobar(8);
    entrar('carlos.vera');
    await carlos.f.whenStable();
    boton(tarjeta('Libro de Cálculo'), 'Ya lo recuperé').click();
    await carlos.f.whenStable();
    await carlos.pulsar('Sí, lo recuperé');
    expect(estado(8)).toBe('resuelta');

    boton(tarjeta('Llaves'), 'Eliminar').click();
    await carlos.f.whenStable();
    [...carlos.el.querySelectorAll<HTMLButtonElement>('dialog button')]
      .find((b) => b.textContent!.includes('Cancelar'))!
      .click();
    await carlos.f.whenStable();
    expect(TestBed.inject(PublicacionesService).obtener(5)).toBeDefined();
    boton(tarjeta('Llaves'), 'Eliminar').click();
    await carlos.f.whenStable();
    [...carlos.el.querySelectorAll<HTMLButtonElement>('dialog button')]
      .find((b) => b.textContent!.trim() === 'Eliminar')!
      .click();
    await carlos.f.whenStable();
    expect(TestBed.inject(PublicacionesService).obtener(5)).toBeUndefined();
  });

  it('coincidencias: enlaza a la comparación y permite descartar', async () => {
    const andrea = await abrir('andrea.morales', 'coincidencias');
    const antes = Number(andrea.contador('coincidencias'));
    const enlaces = [...andrea.el.querySelectorAll('app-match-card a.btn')].map((a) =>
      a.getAttribute('href'),
    );
    expect(enlaces).toContain('/objeto/2?con=1');
    await andrea.pulsar('Descartar');
    [...andrea.el.querySelectorAll<HTMLButtonElement>('dialog button')]
      .find((b) => b.textContent!.trim() === 'Descartar')!
      .click();
    await andrea.f.whenStable();
    expect(andrea.el.querySelectorAll('app-match-card').length).toBe(antes - 1);
  });

  it('avisos: marca uno, marca todos y enlaza', async () => {
    const n = TestBed.inject(NotificacionesService);
    n.notificar(2, 'caso', 'Aviso de prueba', '/objeto/2');
    const andrea = await abrir('andrea.morales', 'avisos');
    expect(andrea.contador('avisos')).toBe('2');
    const enlace = [...andrea.el.querySelectorAll('a')].find(
      (a) => a.textContent === 'Aviso de prueba',
    )!;
    expect(enlace.getAttribute('href')).toBe('/objeto/2');
    andrea.el.querySelector<HTMLButtonElement>('[aria-label="Marcar como leído"]')!.click();
    await andrea.f.whenStable();
    expect(n.noLeidas()).toBe(1);
    await andrea.pulsar('Marcar todas');
    expect(n.noLeidas()).toBe(0);
    expect(andrea.el.querySelector('.nuevo')).toBeNull();
  });

  it('perfil: valida el teléfono y guarda', async () => {
    const maria = await abrir('maria.cedeno', 'perfil');
    const tel = maria.el.querySelector<HTMLInputElement>('#telefono')!;
    tel.value = '123';
    tel.dispatchEvent(new Event('input'));
    await maria.pulsar('Guardar');
    expect(tel.getAttribute('aria-invalid')).toBe('true');
    tel.value = '0971112223';
    tel.dispatchEvent(new Event('input'));
    await maria.pulsar('Guardar');
    expect(TestBed.inject(AuthService).usuarioActual()!.telefono).toBe('0971112223');
  });

  it('sin ?tab= abre donde hay reclamos pendientes; el admin solo tiene avisos y perfil', async () => {
    const activa = (el: HTMLElement) => el.querySelector('[aria-selected=true]')!.id;
    expect(activa((await abrir('carlos.vera')).el)).toBe('tab-publicaciones');
    await reclamar('andrea.morales', 'un dinosaurio');
    expect(activa((await abrir('carlos.vera')).el)).toBe('tab-recibidos');
    const admin = await abrir('admin', 'publicaciones');
    expect([...admin.el.querySelectorAll('[role=tab]')].map((t) => t.id)).toEqual([
      'tab-avisos',
      'tab-perfil',
    ]);
    admin.f.destroy();
    expect(activa((await abrir('admin')).el)).toBe('tab-avisos');
  });

  it('muestra un estado vacío en cada pestaña sin datos', async () => {
    TestBed.inject(AuthService).registrar('Nueva Persona', 'nueva@espe.edu.ec', 'Segura2026');
    for (const tab of ['publicaciones', 'coincidencias', 'reclamos', 'recibidos', 'avisos']) {
      const f = TestBed.createComponent(MiEspacio);
      f.componentRef.setInput('tab', tab);
      await f.whenStable();
      expect((f.nativeElement as HTMLElement).querySelector('app-empty-state')).not.toBeNull();
      f.destroy();
    }
  });

  it('permite acceder desde el menú móvil a ambos tipos de reclamo y a Perfil', async () => {
    const { f, el } = await abrir('carlos.vera', 'publicaciones');
    el.querySelectorAll<HTMLButtonElement>('.secciones-principales button')[2].click();
    await f.whenStable();
    expect(el.querySelector('#panel-reclamos')).not.toBeNull();
    el.querySelectorAll<HTMLButtonElement>('.secciones-reclamos button')[1].click();
    await f.whenStable();
    expect(el.querySelector('#panel-recibidos')).not.toBeNull();
    const select = el.querySelector<HTMLSelectElement>('#mas-secciones')!;
    select.value = 'perfil';
    select.dispatchEvent(new Event('change'));
    await f.whenStable();
    expect(el.querySelector('#panel-perfil')).not.toBeNull();
    expect(select.value).toBe('perfil');
  });
});
