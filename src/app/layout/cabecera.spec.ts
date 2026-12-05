import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { NotificacionesService } from '../core/services/notificaciones.service';
import { Cabecera } from './cabecera';

describe('Cabecera', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function crear(correo?: string) {
    if (correo) TestBed.inject(AuthService).login(correo, 'Demo2026*');
    const f = TestBed.createComponent(Cabecera);
    document.body.appendChild(f.nativeElement);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const chip = () => el.querySelector<HTMLButtonElement>('.chip');
    const menu = () => el.querySelector<HTMLElement>('[role="menu"]')!;
    const nav = () => el.querySelector('nav')!.textContent ?? '';
    return { f, el, chip, menu, nav };
  }

  afterEach(() => document.body.replaceChildren());

  it('como visitante muestra "Iniciar sesión" y no ofrece Publicar ni el menú', async () => {
    const { el, chip, nav } = await crear();
    expect(chip()).toBeNull();
    expect(el.querySelector('.lado')!.textContent).toContain('Iniciar sesión');
    expect(nav()).not.toContain('Publicar');
  });

  it('con sesión muestra el chip con la inicial y el primer nombre, y Publicar en la navegación', async () => {
    const { chip, nav, el } = await crear('andrea.morales@espe.edu.ec');
    expect(chip()!.querySelector('.inicial')!.textContent!.trim()).toBe('A');
    expect(chip()!.querySelector('.nombre')!.textContent!.trim()).toBe('Andrea');
    expect(nav()).toContain('Publicar');
    expect(el.querySelector('[aria-label^="Cerrar sesión"]')).toBeNull();
  });

  it('el menú abre, muestra los avisos sin leer y cierra con Escape devolviendo el foco', async () => {
    const { f, chip, menu } = await crear('andrea.morales@espe.edu.ec');
    expect(chip()!.getAttribute('aria-expanded')).toBe('false');
    expect(menu().hidden).toBe(true);

    chip()!.click();
    await f.whenStable();
    expect(chip()!.getAttribute('aria-expanded')).toBe('true');
    expect(menu().hidden).toBe(false);
    const textos = Array.from(menu().querySelectorAll('[role="menuitem"]')).map((i) => i.textContent!.trim());
    expect(textos[0]).toBe('Mi espacio');
    expect(textos[1]).toMatch(/^Avisos\s*1 sin leer$/);
    expect(textos[2]).toBe('Cerrar sesión');
    expect(document.activeElement?.textContent?.trim()).toBe('Mi espacio');

    menu().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(document.activeElement?.textContent?.trim()).toMatch(/^Avisos/);

    menu().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await f.whenStable();
    expect(chip()!.getAttribute('aria-expanded')).toBe('false');
    expect(menu().hidden).toBe(true);
    expect(document.activeElement).toBe(chip());
  });

  it('el menú se cierra con un clic fuera', async () => {
    const { f, chip, menu } = await crear('andrea.morales@espe.edu.ec');
    chip()!.click();
    await f.whenStable();
    document.body.click();
    await f.whenStable();
    expect(menu().hidden).toBe(true);
  });

  describe('campana de avisos', () => {
    const campana = (el: HTMLElement) => el.querySelector<HTMLAnchorElement>('a.campana');
    const globo = (el: HTMLElement) => campana(el)!.querySelector('.globo');

    it('no se muestra sin sesión', async () => {
      const { el } = await crear();
      expect(campana(el)).toBeNull();
    });

    it('muestra el número de avisos sin leer, lleva a Avisos y cambia su aria-label', async () => {
      const { f, el } = await crear('andrea.morales@espe.edu.ec');
      expect(globo(el)!.textContent!.trim()).toBe('1');
      expect(campana(el)!.getAttribute('aria-label')).toBe('1 aviso sin leer');
      expect(campana(el)!.getAttribute('href')).toBe('/mi-espacio?tab=avisos');

      const avisos = TestBed.inject(NotificacionesService);
      avisos.notificar(2, 'sistema', 'Otro aviso');
      avisos.notificar(2, 'sistema', 'Y otro más');
      await f.whenStable();
      expect(globo(el)!.textContent!.trim()).toBe('3');
      expect(campana(el)!.getAttribute('aria-label')).toBe('3 avisos sin leer');
    });

    it('se oculta en 0 y dice "Sin avisos nuevos"', async () => {
      const { f, el } = await crear('andrea.morales@espe.edu.ec');
      TestBed.inject(NotificacionesService).marcarTodasLeidas();
      await f.whenStable();
      expect(campana(el)).not.toBeNull();
      expect(globo(el)).toBeNull();
      expect(campana(el)!.getAttribute('aria-label')).toBe('Sin avisos nuevos');
    });

    it('muestra "9+" con más de nueve, también para el administrador', async () => {
      const { f, el } = await crear('admin@espe.edu.ec');
      expect(globo(el)).toBeNull();
      const avisos = TestBed.inject(NotificacionesService);
      for (let i = 0; i < 12; i++) avisos.notificar(1, 'sistema', `Aviso ${i}`);
      await f.whenStable();
      expect(globo(el)!.textContent!.trim()).toBe('9+');
      expect(campana(el)!.getAttribute('aria-label')).toBe('12 avisos sin leer');
      expect(campana(el)!.getAttribute('href')).toBe('/mi-espacio?tab=avisos');
    });
  });

  it('el administrador navega por Inicio, Explorar y Administración, sin Publicar ni Mi espacio', async () => {
    const { el, chip } = await crear('admin@espe.edu.ec');
    expect(chip()!.querySelector('.nombre')!.textContent!.trim()).toBe('Admin');
    const enlaces = Array.from(el.querySelectorAll('nav a')).map((a) => a.textContent!.trim());
    expect(enlaces).toEqual(['Inicio', 'Explorar', 'Administración']);
    expect(el.querySelector('nav a[href="/admin"]')).not.toBeNull();
    expect(el.textContent).not.toContain('Publicar');
  });

  it('el menú del administrador lleva Avisos (con contador, a ?tab=avisos) y Cerrar sesión', async () => {
    const { f, chip, menu } = await crear('admin@espe.edu.ec');
    const avisos = TestBed.inject(NotificacionesService);
    avisos.notificar(1, 'sistema', 'Hay un reporte nuevo.');
    avisos.notificar(1, 'sistema', 'Hay otro reporte.');

    chip()!.click();
    await f.whenStable();
    const items = Array.from(menu().querySelectorAll<HTMLElement>('[role="menuitem"]'));
    const textos = items.map((i) => i.textContent!.trim().replace(/\s+/g, ' '));
    expect(textos).toEqual(['Avisos 2 sin leer', 'Cerrar sesión']);
    expect(items[0].getAttribute('href')).toBe('/mi-espacio?tab=avisos');
    expect(menu().textContent).not.toContain('Administración');
    expect(menu().textContent).not.toContain('Mi espacio');
  });
});
