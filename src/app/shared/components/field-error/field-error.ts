import { Component, computed, input } from '@angular/core';
import { ValidationErrors } from '@angular/forms';
import { mensajeError } from '../../../core/utils/validators';
import { Icon } from '../icon/icon';

/**
 * Mensaje de error de un campo. El id va en la propia etiqueta para usarlo en aria-describedby:
 * <app-field-error id="titulo-error" [errores]="control.errors" [visible]="control.touched" />
 */
@Component({
  selector: 'app-field-error',
  imports: [Icon],
  template: `
    @if (mensaje(); as m) {
      <span><app-icon nombre="alerta" [tam]="16" /> {{ m }}</span>
    }
  `,
  styles: `
    span { display: flex; align-items: center; gap: 0.375rem; color: var(--fi-error); font-size: 0.875rem; }
  `,
})
export class FieldError {
  readonly errores = input<ValidationErrors | null>();
  readonly visible = input(false);
  /** Mensaje directo (por ejemplo, un error devuelto por un servicio). */
  readonly texto = input('');

  protected readonly mensaje = computed(
    () => this.texto() || (this.visible() ? mensajeError(this.errores()) : null),
  );
}
