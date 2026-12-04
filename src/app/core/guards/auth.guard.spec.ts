import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { routes } from '../../app.routes';
import { AuthService } from '../services/auth.service';

registerLocaleData(localeEs);

describe('Guards de rutas', () => {
  async function destino(ruta: string, correo?: string) {
    localStorage.clear();
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({ providers: [provideRouter(routes, withComponentInputBinding())] });
    if (correo) TestBed.inject(AuthService).login(`${correo}@espe.edu.ec`, 'Demo2026*');
    const router = TestBed.inject(Router);
    await router.navigateByUrl(ruta);
    return router.url;
  }

  it('el visitante va a login con la ruta de retorno', async () => {
    for (const r of ['/publicar', '/mi-espacio', '/admin']) {
      expect(await destino(r)).toBe(`/login?volver=${encodeURIComponent(r)}`);
    }
    expect(await destino('/objeto/1')).toBe('/objeto/1');
  });

  it('el usuario no entra a admin y el admin no publica', async () => {
    expect(await destino('/admin', 'carlos.vera')).toBe('/');
    expect(await destino('/publicar', 'carlos.vera')).toBe('/publicar');
    expect(await destino('/publicar', 'admin')).toBe('/admin');
    expect(await destino('/admin', 'admin')).toBe('/admin');
  });

  it('con sesión iniciada no se vuelve a login ni registro', async () => {
    expect(await destino('/login', 'carlos.vera')).toBe('/');
    expect(await destino('/registro', 'carlos.vera')).toBe('/');
  });
});
