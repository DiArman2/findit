import { registerLocaleData } from '@angular/common';
import localeEs from '@angular/common/locales/es';
import { TestBed } from '@angular/core/testing';
import { NuevaPublicacion } from '../../../core/models/models';
import { PublicacionForm } from './publicacion-form';

registerLocaleData(localeEs);

describe('PublicacionForm', () => {
  async function crear(inputs: Record<string, unknown> = {}) {
    const f = TestBed.createComponent(PublicacionForm);
    for (const [k, v] of Object.entries(inputs)) f.componentRef.setInput(k, v);
    const emitidos: NuevaPublicacion[] = [];
    f.componentInstance.guardar.subscribe((d) => emitidos.push(d));
    await f.whenStable();
    const raiz = (f.nativeElement as HTMLElement).shadowRoot!;
    const paso = () => raiz.querySelector('[aria-current=step]')!.textContent!.trim();
    const escribir = (datos: Record<string, string>) => {
      for (const [id, v] of Object.entries(datos)) {
        const el = raiz.querySelector<HTMLInputElement>(`#${id}`)!;
        el.value = v;
        el.dispatchEvent(new Event('input'));
      }
    };
    const elegir = (id: string, indice: number) => {
      const s = raiz.querySelector<HTMLSelectElement>(`#${id}`)!;
      s.selectedIndex = indice;
      s.dispatchEvent(new Event('change'));
    };
    const continuar = async () => {
      raiz.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
      await f.whenStable();
    };
    const paso1 = async () => {
      elegir('categoriaId', 1);
      elegir('lugarId', 1);
      escribir({ fechaEvento: '2026-01-10' });
      await continuar();
    };
    return { f, raiz, paso, escribir, continuar, paso1, emitidos };
  }

  it('usa Shadow DOM y no avanza del paso 1 con datos incompletos o fecha futura', async () => {
    const { raiz, paso, escribir, continuar } = await crear();
    expect(raiz).not.toBeNull();
    await continuar();
    expect(paso()).toContain('Qué pasó');
    expect(raiz.querySelector('#tipo-error')!.textContent).toContain('obligatorio');
    expect(raiz.querySelector('#categoriaId')!.getAttribute('aria-invalid')).toBe('true');
    escribir({ fechaEvento: '2999-01-01' });
    await continuar();
    expect(raiz.querySelector('#fecha-error')!.textContent).toContain('posterior a hoy');
  });

  it('pérdida: no pide verificación y emite los datos en el paso 3', async () => {
    const { raiz, paso, escribir, continuar, paso1, emitidos } = await crear({ tipoInicial: 'perdido' });
    await paso1();
    expect(paso()).toContain('Detalles');
    expect(raiz.querySelector('#preguntaVerificacion')).toBeNull();
    escribir({ titulo: '  abc  ', descripcion: 'Una descripción suficiente' });
    await continuar();
    expect(raiz.querySelector('#titulo-error')!.textContent).toContain('al menos 5');
    escribir({ titulo: 'Termo plateado' });
    await continuar();
    expect(paso()).toContain('Revisar');
    expect(emitidos).toEqual([]);
    await continuar();
    expect(emitidos[0]).toMatchObject({ tipo: 'perdido', categoriaId: 1, lugarId: 1, titulo: 'Termo plateado' });
    expect(emitidos[0].respuestaVerificacion).toBeUndefined();
  });

  it('hallazgo: exige resguardo, pregunta y respuesta', async () => {
    const { raiz, paso, escribir, continuar, paso1, emitidos } = await crear({ tipoInicial: 'encontrado' });
    await paso1();
    escribir({ titulo: 'Termo plateado', descripcion: 'Una descripción suficiente' });
    await continuar();
    for (const id of ['resguardo', 'pregunta', 'respuesta']) {
      expect(raiz.querySelector(`#${id}-error`)!.textContent).toContain('obligatorio');
    }
    escribir({ lugarResguardo: 'Lo tengo conmigo', preguntaVerificacion: '¿Qué sticker tiene?', respuestaVerificacion: 'un gato' });
    await continuar();
    expect(paso()).toContain('Revisar');
    await continuar();
    expect(emitidos[0]).toMatchObject({ lugarResguardo: 'Lo tengo conmigo', respuestaVerificacion: 'un gato' });
  });

  it('con imagen exige el texto alternativo', async () => {
    const { f, raiz, paso, escribir, continuar, paso1 } = await crear({ tipoInicial: 'perdido' });
    await paso1();
    escribir({ titulo: 'Termo plateado', descripcion: 'Una descripción suficiente' });
    f.componentInstance['fijarImagen']('data:image/jpeg;base64,AA');
    await f.whenStable();
    await continuar();
    expect(paso()).toContain('Detalles');
    expect(raiz.querySelector('#alt-error')!.textContent).toContain('obligatorio');
  });
});
