import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { AuthService } from '../core/services/auth.service';
import { BarraInferior } from './barra-inferior';

describe('BarraInferior', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
  });

  async function enlaces(correo?: string) {
    if (correo) TestBed.inject(AuthService).login(correo, 'Demo2026*');
    const f = TestBed.createComponent(BarraInferior);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    return Array.from(el.querySelectorAll('a')).map((a) => ({
      texto: a.textContent!.trim(),
      href: a.getAttribute('href'),
    }));
  }

  it('al visitante le ofrece Inicio, Explorar, Publicar y Entrar', async () => {
    const lista = await enlaces();
    expect(lista.map((e) => e.texto)).toEqual(['Inicio', 'Explorar', 'Publicar', 'Entrar']);
    expect(lista[1].href).toBe('/#explorar');
  });

  it('a un usuario le ofrece Inicio, Explorar, Publicar y Mi espacio', async () => {
    const lista = await enlaces('carlos.vera@espe.edu.ec');
    expect(lista.map((e) => e.texto)).toEqual(['Inicio', 'Explorar', 'Publicar', 'Mi espacio']);
    expect(lista[1].href).toBe('/#explorar');
  });

  it('al administrador le ofrece Inicio, Explorar y Administración, sin Publicar ni Mi espacio', async () => {
    const lista = await enlaces('admin@espe.edu.ec');
    expect(lista.map((e) => e.texto)).toEqual(['Inicio', 'Explorar', 'Administración']);
    expect(lista[1].href).toBe('/#explorar');
    expect(lista[2].href).toBe('/admin');
  });
});
