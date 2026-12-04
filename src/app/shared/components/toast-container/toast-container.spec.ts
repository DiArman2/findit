import { TestBed } from '@angular/core/testing';
import { ToastService } from '../../../core/services/toast.service';
import { ToastContainer } from './toast-container';

describe('ToastContainer', () => {
  it('muestra los mensajes del servicio y permite cerrarlos', async () => {
    const f = TestBed.createComponent(ToastContainer);
    const el = f.nativeElement as HTMLElement;
    TestBed.inject(ToastService).mostrar('Guardado', 'exito');
    await f.whenStable();
    expect(el.querySelector('[role=status]')!.textContent).toContain('Guardado');

    el.querySelector('button')!.click();
    await f.whenStable();
    expect(el.querySelector('.toast')).toBeNull();
  });
});
