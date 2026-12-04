import { TestBed } from '@angular/core/testing';
import { MatchBreakdown } from './match-breakdown';

describe('MatchBreakdown', () => {
  it('muestra los cuatro criterios con su peso', async () => {
    const f = TestBed.createComponent(MatchBreakdown);
    f.componentRef.setInput('desglose', { categoria: 1, lugar: 0.5, fecha: 0.93, texto: 0.3 });
    await f.whenStable();
    const filas = [...f.nativeElement.querySelectorAll('dl > div')].map((d) => (d as HTMLElement).textContent!);
    expect(filas.length).toBe(4);
    expect(filas[0]).toContain('35 %');
    expect(filas[1]).toContain('50 %');
  });
});
