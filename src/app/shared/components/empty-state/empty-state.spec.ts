import { TestBed } from '@angular/core/testing';
import { EmptyState } from './empty-state';

describe('EmptyState', () => {
  it('muestra el título y emite la acción', async () => {
    const f = TestBed.createComponent(EmptyState);
    f.componentRef.setInput('titulo', 'Sin avisos');
    f.componentRef.setInput('textoAccion', 'Publicar');
    let veces = 0;
    f.componentInstance.accion.subscribe(() => veces++);
    await f.whenStable();
    expect(f.nativeElement.querySelector('h3').textContent).toBe('Sin avisos');
    f.nativeElement.querySelector('button').click();
    expect(veces).toBe(1);
  });
});
