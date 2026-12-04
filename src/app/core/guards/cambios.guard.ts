import { CanDeactivateFn } from '@angular/router';

/** Vista que puede tener datos sin guardar. */
export interface ConCambios {
  puedeSalir(): boolean | Promise<boolean>;
}

/** Pregunta antes de abandonar una vista con datos sin guardar. */
export const cambiosGuard: CanDeactivateFn<ConCambios> = (vista) => vista.puedeSalir();
