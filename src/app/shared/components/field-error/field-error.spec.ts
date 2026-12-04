import { TestBed } from '@angular/core/testing';
import { FieldError } from './field-error';

describe('FieldError', () => {
  it('solo muestra el mensaje cuando es visible', async () => {
    const f = TestBed.createComponent(FieldError);
    f.componentRef.setInput('errores', { required: true });
    await f.whenStable();
    expect(f.nativeElement.textContent.trim()).toBe('');
    f.componentRef.setInput('visible', true);
    await f.whenStable();
    expect(f.nativeElement.textContent).toContain('obligatorio');
  });
});
