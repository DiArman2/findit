import { TestBed } from '@angular/core/testing';
import { simularDialogo } from '../../testing/dialogo';
import { ConfirmDialog } from './confirm-dialog';

describe('ConfirmDialog', () => {
  async function crear() {
    simularDialogo();
    const f = TestBed.createComponent(ConfirmDialog);
    await f.whenStable();
    return { f, el: f.nativeElement as HTMLElement };
  }

  it('devuelve null al cancelar y texto vacío al confirmar sin motivo', async () => {
    const { f, el } = await crear();
    const a = f.componentInstance.abrir({ titulo: '¿Seguro?' });
    await f.whenStable();
    el.querySelector<HTMLButtonElement>('button[type=button]')!.click();
    expect(await a).toBeNull();
    const b = f.componentInstance.abrir({ titulo: '¿Seguro?' });
    await f.whenStable();
    el.querySelector<HTMLButtonElement>('button[type=submit]')!.click();
    expect(await b).toBe('');
  });

  it('exige el motivo cuando es obligatorio', async () => {
    const { f, el } = await crear();
    const r = f.componentInstance.abrir({ titulo: 'Retirar', motivo: { etiqueta: 'Motivo', minimo: 5 } });
    await f.whenStable();
    const enviar = el.querySelector<HTMLButtonElement>('button[type=submit]')!;
    enviar.click();
    await f.whenStable();
    expect(el.querySelector('#' + el.querySelector('textarea')!.getAttribute('aria-describedby'))!.textContent).toContain('obligatorio');
    const t = el.querySelector('textarea')!;
    t.value = ' Contenido ofensivo ';
    t.dispatchEvent(new Event('input'));
    enviar.click();
    expect(await r).toBe('Contenido ofensivo');
  });
});
