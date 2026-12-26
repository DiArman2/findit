import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';
import { App } from '../../app';
import { routes } from '../../app.routes';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { ContactosService } from '../../core/services/contactos.service';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { StorageService } from '../../core/services/storage.service';
import { ToastService } from '../../core/services/toast.service';
import { simularDialogo } from '../../shared/testing/dialogo';
import { Admin } from './admin';

registerLocaleData(localeEs);

describe('Admin', () => {
  beforeEach(() => {
    localStorage.clear();
    simularDialogo();
    TestBed.configureTestingModule({
      providers: [provideRouter(routes, withComponentInputBinding())],
    });
  });
  afterEach(() => vi.restoreAllMocks());

  const entrar = (u: string) => TestBed.inject(AuthService).login(`${u}@espe.edu.ec`, 'Demo2026*');

  async function abrir(ruta = '/admin') {
    const h = await RouterTestingHarness.create(ruta);
    const el = h.fixture.nativeElement as HTMLElement;
    const estable = () => h.fixture.whenStable();
    await estable();
    const pulsar = async (selector: string, texto: string) => {
      const b = [...el.querySelectorAll<HTMLButtonElement>(selector)].find((x) =>
        x.textContent!.includes(texto),
      );
      if (!b) throw new Error(`No hay botón "${texto}"`);
      b.click();
      await estable();
    };
    const escribir = async (texto: string) => {
      const t = el.querySelector<HTMLTextAreaElement>('dialog[open] textarea')!;
      t.value = texto;
      t.dispatchEvent(new Event('input'));
      await estable();
    };
    return { h, el, pulsar, escribir, estable, texto: () => el.textContent! };
  }

  /** Andrea reclama la mochila, Carlos acepta y Andrea reporta. */
  function reportar() {
    const casos = TestBed.inject(CasosService);
    entrar('andrea.morales');
    const c = casos.reclamar(2, 'un dinosaurio');
    entrar('carlos.vera');
    casos.aceptar(c.id);
    entrar('andrea.morales');
    casos.reportar(c.id, 'No responde a mis mensajes');
    return c.id;
  }

  const contador = (el: HTMLElement, id: string) =>
    el.querySelector(`#tab-${id} .cuenta`)?.firstChild?.textContent?.trim();

  it('un usuario normal y un visitante no pueden entrar', async () => {
    const router = TestBed.inject(Router);
    await RouterTestingHarness.create();
    await router.navigateByUrl('/admin');
    expect(router.url).toBe('/login?volver=%2Fadmin');
    entrar('carlos.vera');
    await router.navigateByUrl('/admin?tab=reportes');
    expect(router.url).toBe('/');
  });

  it('muestra un solo hilo reportado y conserva la decisión al resolverlo', async () => {
    const contactos = TestBed.inject(ContactosService);
    entrar('carlos.vera');
    const primero = contactos.iniciar(1, 'Primer mensaje reportado');
    contactos.reportar(primero.id, 'Motivo del primer contacto');
    entrar('maria.cedeno');
    const segundo = contactos.iniciar(1, 'Segundo mensaje reportado');
    contactos.reportar(segundo.id, 'Motivo del segundo contacto');
    entrar('andrea.morales');
    contactos.iniciar(2, 'Conversación que no se reportó');

    entrar('admin');
    const url = `/admin?tab=mensajes&contacto=${primero.id}`;
    const { el, texto, pulsar, escribir } = await abrir(url);
    expect(contador(el, 'mensajes')).toBe('2');
    expect(el.querySelectorAll('app-reportes-mensajes .fila')).toHaveLength(2);
    expect(el.querySelectorAll('app-reportes-mensajes .hilo')).toHaveLength(1);
    expect(texto()).not.toContain('Conversación que no se reportó');

    expect(el.querySelector('.bandeja--abierta')).not.toBeNull();
    expect(el.querySelector('.conversacion .contenido')!.textContent).toBe('Primer mensaje reportado');
    await pulsar('.hilo button', 'Resolver y cerrar contacto');
    await escribir('Se revisó y se cierra el contacto.');
    await pulsar('dialog[open] button', 'Resolver');

    expect(contador(el, 'mensajes')).toBe('1');
    expect(el.querySelector('.hilo [role="status"]')!.textContent).toContain(
      'Se revisó y se cierra el contacto.',
    );
    expect(contactos.reportados().find((c) => c.id === primero.id)?.estado).toBe('cerrado');
    expect(contactos.reportados().find((c) => c.id === segundo.id)?.reporte?.resolucion).toBeUndefined();
  });

  it('modera publicaciones en cualquier estado, con búsqueda', async () => {
    entrar('admin');
    const { el, texto, estable, pulsar } = await abrir();
    expect(contador(el, 'moderacion')).toBeUndefined();
    expect(texto()).toContain('Publicaciones: 10');
    expect(el.querySelectorAll('app-moderacion li').length).toBe(6);
    await pulsar('.estados button', 'Pendientes');
    expect(el.querySelectorAll('app-moderacion li')).toHaveLength(0);
    await pulsar('.estados button', 'Todas');
    expect(el.querySelectorAll('app-moderacion li')).toHaveLength(6);
    const q = el
      .querySelector('app-filter-bar')!
      .shadowRoot!.querySelector<HTMLInputElement>('#q')!;
    q.value = 'cuaderno universitario';
    q.dispatchEvent(new Event('input'));
    await estable();
    expect(texto()).toContain('1 publicación');
    const fila = el.querySelector('app-moderacion li')!;
    expect(fila.querySelector('a')!.getAttribute('href')).toBe('/objeto/10');
    expect(
      [...fila.querySelectorAll('app-status-badge')].map(
        (b) => b.shadowRoot!.querySelector('span')!.textContent,
      ),
    ).toEqual(['Encontrado', 'Resuelta']);
  });

  it('abre desde el aviso la publicación pendiente exacta y actualiza su contador', async () => {
    entrar('andrea.morales');
    const nueva = TestBed.inject(PublicacionesService).crear({
      tipo: 'perdido',
      titulo: 'Bufanda roja',
      descripcion: 'Bufanda de lana olvidada en el campus.',
      categoriaId: 1,
      lugarId: 1,
      fechaEvento: '2026-11-25',
    });
    entrar('admin');
    const enlace = TestBed.inject(NotificacionesService).mias().find((aviso) =>
      aviso.enlace?.includes(`publicacion=${nueva.id}#`),
    )?.enlace;
    expect(enlace).toBeDefined();
    const { el, pulsar, texto } = await abrir(enlace);
    expect(contador(el, 'moderacion')).toBe('1');
    expect(el.querySelectorAll('app-moderacion .filas li')).toHaveLength(1);
    expect(el.querySelector(`#publicacion-${nueva.id}`)?.textContent).toContain('Bufanda roja');
    await pulsar('app-moderacion li button', 'Aprobar');
    expect(contador(el, 'moderacion')).toBeUndefined();
    expect(texto()).toContain('Publicaciones: 11');
  });

  it('retiro sin motivo: no se retira y muestra el error', async () => {
    entrar('admin');
    const { el, pulsar, escribir } = await abrir();
    const titulo = el.querySelector('app-moderacion h4')!.textContent!;
    await pulsar('app-moderacion li button', 'Retirar');
    await pulsar('dialog[open] button[type=submit]', 'Retirar');
    expect(el.querySelector('dialog[open]')!.textContent).toContain('obligatorio');
    await escribir('no');
    await pulsar('dialog[open] button[type=submit]', 'Retirar');
    expect(el.querySelector('dialog[open]')!.textContent).toContain('al menos 5');
    expect(
      TestBed.inject(PublicacionesService)
        .todas()
        .some((p) => p.titulo === titulo),
    ).toBe(true);
  });

  it('retiro con motivo: se elimina y el autor recibe el motivo', async () => {
    entrar('admin');
    const { el, pulsar, escribir } = await abrir('/admin?q=audifonos');
    await pulsar('app-moderacion li button', 'Retirar');
    await escribir('Datos personales visibles');
    await pulsar('dialog[open] button[type=submit]', 'Retirar');
    expect(TestBed.inject(PublicacionesService).obtener(9)?.estado).toBe('retirada');
    expect(contador(el, 'moderacion')).toBeUndefined();
    entrar('maria.cedeno');
    expect(TestBed.inject(NotificacionesService).mias()[0].mensaje).toContain(
      'Datos personales visibles',
    );
  });

  it('muestra como toast el error del servicio al retirar', async () => {
    entrar('admin');
    vi.spyOn(TestBed.inject(PublicacionesService), 'eliminar').mockImplementation(() => {
      throw new Error('La publicación no existe.');
    });
    const { pulsar, escribir } = await abrir();
    await pulsar('app-moderacion li button', 'Retirar');
    await escribir('Contenido no apto');
    await pulsar('dialog[open] button[type=submit]', 'Retirar');
    expect(TestBed.inject(ToastService).mensajes().at(-1)).toMatchObject({
      tipo: 'error',
      texto: 'La publicación no existe.',
    });
  });

  it('resuelve un reporte con ambas respuestas a la vista y sin mostrar contactos', async () => {
    const id = reportar();
    entrar('admin');
    const { el, pulsar, escribir, texto } = await abrir();
    expect(el.querySelector('[aria-selected=true]')!.id).toBe('tab-reportes');
    expect(contador(el, 'reportes')).toBe('1');
    for (const t of [
      'Andrea Morales (quien reclama)',
      'No responde a mis mensajes',
      'un dinosaurio verde',
      'Reclamo aceptado',
    ]) {
      expect(texto()).toContain(t);
    }
    expect(el.innerHTML).not.toMatch(/(carlos\.vera|andrea\.morales)@|0987654321|0991234567/);

    await pulsar('app-reportes button', 'Resolver');
    await pulsar('dialog[open] button[type=submit]', 'Cerrar el caso');
    expect(el.querySelector('dialog[open]')!.textContent).toContain('obligatorio');
    await escribir('Se coordinó la entrega en Seguridad');
    await pulsar('dialog[open] button[type=submit]', 'Cerrar el caso');

    const casos = TestBed.inject(CasosService);
    expect(casos.obtener(id)).toMatchObject({ estado: 'cerrado', resultado: 'moderacion' });
    expect(contador(el, 'reportes')).toBeUndefined();
    expect(texto()).toContain('No hay reportes pendientes');
    const resueltos = el.querySelector('app-reportes details')!;
    expect(resueltos.textContent).toContain('Reportes resueltos (1)');
    expect(resueltos.textContent).toContain('Decisión: Se coordinó la entrega en Seguridad');
  });

  it('si se retira la publicación reportada, el reporte no queda pendiente para siempre', async () => {
    reportar();
    entrar('admin');
    TestBed.inject(PublicacionesService).eliminar(2, 'Contenido no apto');
    const { el, texto } = await abrir('/admin?tab=reportes');
    expect(contador(el, 'reportes')).toBeUndefined();
    expect(texto()).toContain('Decisión: Publicación retirada por moderación: Contenido no apto');
  });

  it('un caso ya cerrado conserva su resultado al resolver el reporte', async () => {
    const id = reportar();
    const casos = TestBed.inject(CasosService);
    entrar('carlos.vera');
    casos.marcarEntregado(id);
    entrar('andrea.morales');
    casos.confirmarRecepcion(id);
    entrar('admin');
    const { pulsar, escribir } = await abrir();
    await pulsar('app-reportes button', 'Resolver');
    await escribir('Se habló con ambas partes');
    await pulsar('dialog[open] button[type=submit]', 'Guardar decisión');
    expect(casos.obtener(id)).toMatchObject({
      resultado: 'recibido',
      reporte: { resolucion: 'Se habló con ambas partes' },
    });
  });

  it('si el autor elimina la publicación de un caso cerrado, el reporte deja de estar pendiente', async () => {
    const id = reportar();
    const casos = TestBed.inject(CasosService);
    entrar('carlos.vera');
    casos.marcarEntregado(id);
    entrar('andrea.morales');
    casos.confirmarRecepcion(id);
    entrar('carlos.vera');
    TestBed.inject(PublicacionesService).eliminar(2);
    entrar('admin');
    const { el, texto } = await abrir('/admin?tab=reportes');
    expect(contador(el, 'reportes')).toBeUndefined();
    expect(texto()).toContain('Sin decisión: la publicación ya no existe.');
  });

  it('restablecer pide confirmación, borra los datos y recarga', async () => {
    entrar('admin');
    const reiniciar = vi.spyOn(TestBed.inject(StorageService), 'reiniciar');
    const recargar = vi
      .spyOn(Admin.prototype as unknown as { recargar(): void }, 'recargar')
      .mockImplementation(() => undefined);
    const { pulsar } = await abrir();
    await pulsar('.opciones summary', 'Opciones');
    await pulsar('button', 'Restablecer datos');
    await pulsar('dialog[open] button', 'Cancelar');
    expect(reiniciar).not.toHaveBeenCalled();
    await pulsar('button', 'Restablecer datos');
    await pulsar('dialog[open] button[type=submit]', 'Restablecer');
    expect(reiniciar).toHaveBeenCalledOnce();
    expect(recargar).toHaveBeenCalledOnce();
  });

  it('el administrador no ve botones de publicar ni de reclamar en ninguna vista', async () => {
    entrar('admin');
    const f = TestBed.createComponent(App);
    const el = f.nativeElement as HTMLElement;
    const router = TestBed.inject(Router);
    for (const ruta of [
      '/',
      '/objeto/1',
      '/objeto/2',
      '/mi-espacio?tab=avisos',
      '/mi-espacio?tab=perfil',
      '/admin',
      '/no-existe',
    ]) {
      await router.navigateByUrl(ruta);
      await f.whenStable();
      expect(router.url).toBe(ruta);
      const enlaces = [...el.querySelectorAll('a, button')];
      expect(enlaces.filter((a) => a.getAttribute('href')?.startsWith('/publicar'))).toEqual([]);
      expect(
        enlaces.filter((a) => /Es mío|Perdí algo|Encontré algo|^\s*Publicar/.test(a.textContent!)),
      ).toEqual([]);
      expect(el.querySelector('#respuesta')).toBeNull();
    }
  });

  it('marca como "Nueva" la publicación con aviso sin leer y abre Moderación con ?tab=moderacion', async () => {
    reportar(); // con un reporte pendiente, /admin sin ?tab= abriría Reportes
    entrar('andrea.morales');
    const p = TestBed.inject(PublicacionesService).crear({
      tipo: 'perdido',
      categoriaId: 5,
      lugarId: 3,
      titulo: 'Termo metálico verde',
      descripcion: 'Termo metálico verde con una calcomanía de la ESPE en un costado.',
      fechaEvento: '2026-12-01',
    });
    entrar('admin');
    const { el, estable } = await abrir('/admin?tab=moderacion&q=termo');
    expect(el.querySelector('[aria-selected=true]')!.id).toBe('tab-moderacion');
    const fila = () =>
      [...el.querySelectorAll('app-moderacion li')].find((li) =>
        li.textContent!.includes(p.titulo),
      )!;
    const otras = () => [...el.querySelectorAll('app-moderacion li')].filter((li) => li !== fila());
    expect(fila().querySelector('.nueva')?.textContent).toContain('Nueva');
    expect(otras().every((li) => !li.querySelector('.nueva'))).toBe(true);

    const avisos = TestBed.inject(NotificacionesService);
    const aviso = avisos.mias().find((n) => n.enlace?.startsWith('/admin?tab=moderacion&publicacion='))!;
    avisos.marcarLeida(aviso.id);
    await estable();
    expect(fila().querySelector('.nueva')).not.toBeNull();
    TestBed.inject(PublicacionesService).aprobar(p.id);
    await estable();
    expect(fila().querySelector('.nueva')).toBeNull();
  });
});
