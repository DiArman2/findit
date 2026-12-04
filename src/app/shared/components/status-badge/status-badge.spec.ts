import { TestBed } from '@angular/core/testing';
import { StatusBadge } from './status-badge';

describe('StatusBadge', () => {
  it('usa Shadow DOM y traduce el valor a texto y tono', async () => {
    const f = TestBed.createComponent(StatusBadge);
    f.componentRef.setInput('valor', 'abierto');
    await f.whenStable();
    const raiz = (f.nativeElement as HTMLElement).shadowRoot!;
    expect(raiz).not.toBeNull();
    expect(raiz.querySelector('span')!.textContent).toBe('Esperando respuesta');

    f.componentRef.setInput('valor', 'rechazado');
    await f.whenStable();
    expect(raiz.querySelector('span')!.className).toBe('error');
  });
});
