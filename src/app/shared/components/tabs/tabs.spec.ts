import { TestBed } from '@angular/core/testing';
import { Tabs } from './tabs';

describe('Tabs', () => {
  it('marca la activa, muestra contadores y cambia con clic y con flechas', async () => {
    const f = TestBed.createComponent(Tabs);
    f.componentRef.setInput('pestanas', [{ id: 'a', texto: 'A', contador: 2 }, { id: 'b', texto: 'B', contador: 0 }]);
    f.componentRef.setInput('activa', 'a');
    const emitidas: string[] = [];
    f.componentInstance.cambio.subscribe((v) => emitidas.push(v));
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    const [a, b] = el.querySelectorAll<HTMLButtonElement>('[role=tab]');
    expect(a.getAttribute('aria-selected')).toBe('true');
    expect(a.textContent).toContain('2 pendientes');
    expect(b.querySelector('.cuenta')).toBeNull();
    expect(b.tabIndex).toBe(-1);
    b.click();
    a.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
    expect(emitidas).toEqual(['b', 'b']);
  });
});
