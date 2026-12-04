import { TestBed } from '@angular/core/testing';
import { Pagination } from './pagination';

describe('Pagination', () => {
  it('marca la página actual, emite la elegida y se oculta con una sola página', async () => {
    const f = TestBed.createComponent(Pagination);
    f.componentRef.setInput('pagina', 1);
    f.componentRef.setInput('total', 9);
    const elegidas: number[] = [];
    f.componentInstance.cambio.subscribe((p) => elegidas.push(p));
    await f.whenStable();
    const el = f.nativeElement as HTMLElement;
    expect(el.querySelector('[aria-current=page]')!.textContent).toBe('1');
    el.querySelector<HTMLButtonElement>('[aria-label="Página siguiente"]')!.click();
    expect(elegidas).toEqual([2]);

    f.componentRef.setInput('total', 6);
    await f.whenStable();
    expect(el.querySelector('nav')).toBeNull();
  });
});
