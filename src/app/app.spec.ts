import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { AuthService } from './core/services/auth.service';

describe('App (shell)', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function crear() {
    const f = TestBed.createComponent(App);
    await f.whenStable();
    return { f, el: f.nativeElement as HTMLElement };
  }

  it('"Saltar al contenido" lleva el foco al main', async () => {
    const { f, el } = await crear();
    document.body.appendChild(el);
    el.querySelector<HTMLAnchorElement>('.saltar')!.click();
    expect(document.activeElement?.id).toBe('contenido');
    f.destroy();
  });

  it('cambia la navegación según el rol: el administrador no ve Publicar', async () => {
    const { f, el } = await crear();
    const barra = () => el.querySelector('app-barra-inferior')!.textContent;
    expect(barra()).toContain('Entrar');

    const auth = TestBed.inject(AuthService);
    auth.login('carlos.vera@espe.edu.ec', 'Demo2026*');
    await f.whenStable();
    expect(barra()).toContain('Publicar');
    expect(barra()).toContain('Mi espacio');

    auth.login('admin@espe.edu.ec', 'Demo2026*');
    await f.whenStable();
    expect(barra()).not.toContain('Publicar');
    expect(barra()).toContain('Administración');
    expect(barra()).not.toContain('Mi espacio');
  });
});
