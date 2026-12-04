import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { Acceso } from './acceso';

describe('Acceso', () => {
  async function crear(inputs: Record<string, string>) {
    localStorage.clear();
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const f = TestBed.createComponent(Acceso);
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const ir = vi.spyOn(TestBed.inject(Router), 'navigateByUrl').mockResolvedValue(true);
    const escribir = (datos: Record<string, string>) => {
      for (const [id, v] of Object.entries(datos)) {
        const i = el.querySelector<HTMLInputElement>(`#${id}`)!;
        i.value = v;
        i.dispatchEvent(new Event('input'));
      }
    };
    const enviar = async () => {
      el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
      await f.whenStable();
    };
    return { f, el, ir, escribir, enviar, auth: TestBed.inject(AuthService) };
  }

  it('login: exige correo institucional y asocia el error al campo', async () => {
    const { el, escribir, enviar, auth } = await crear({ modo: 'login' });
    escribir({ correo: 'ana@gmail.com', clave: 'x' });
    await enviar();
    const correo = el.querySelector('#correo')!;
    expect(correo.getAttribute('aria-invalid')).toBe('true');
    expect(el.querySelector('#' + correo.getAttribute('aria-describedby'))!.textContent).toContain('@espe.edu.ec');
    expect(auth.autenticado()).toBe(false);
  });

  it('login: muestra el error del servicio si la clave no es correcta', async () => {
    const { el, escribir, enviar } = await crear({ modo: 'login' });
    escribir({ correo: 'carlos.vera@espe.edu.ec', clave: 'mala' });
    await enviar();
    expect(el.querySelector('[role=alert]')!.textContent).toContain('incorrectos');
  });

  it('login: una cuenta de demostración entra y vuelve a la ruta pedida', async () => {
    const { el, f, ir, enviar, auth } = await crear({ modo: 'login', volver: '/publicar' });
    el.querySelectorAll<HTMLButtonElement>('details button')[1].click();
    await f.whenStable();
    await enviar();
    expect(auth.usuarioActual()?.correo).toBe('andrea.morales@espe.edu.ec');
    expect(ir).toHaveBeenCalledWith('/publicar');
  });

  it('login: no acepta un retorno externo', async () => {
    const { ir, escribir, enviar } = await crear({ modo: 'login', volver: '//sitio.malo' });
    escribir({ correo: 'admin@espe.edu.ec', clave: 'Demo2026*' });
    await enviar();
    expect(ir).toHaveBeenCalledWith('/admin');
  });

  it('registro: valida la confirmación y crea la cuenta con sesión iniciada', async () => {
    const { el, escribir, enviar, auth } = await crear({ modo: 'registro' });
    escribir({ nombre: 'Luis Paz', correo: 'luis.paz@espe.edu.ec', clave: 'Segura2026', confirmar: 'otra' });
    await enviar();
    expect(el.querySelector('#confirmar-error')!.textContent).toContain('no coinciden');
    escribir({ confirmar: 'Segura2026' });
    await enviar();
    expect(auth.usuarioActual()?.nombre).toBe('Luis Paz');
  });
});
