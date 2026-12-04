import { TestBed } from '@angular/core/testing';
import { ScoreRing } from './score-ring';

describe('ScoreRing', () => {
  it('muestra el porcentaje con nombre accesible', async () => {
    const f = TestBed.createComponent(ScoreRing);
    f.componentRef.setInput('valor', 0.864);
    await f.whenStable();
    const svg = f.nativeElement.querySelector('svg');
    expect(svg.getAttribute('aria-label')).toBe('86 % de coincidencia');
    expect(svg.textContent).toContain('86%');
  });
});
