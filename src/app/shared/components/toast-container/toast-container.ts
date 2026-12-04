import { Component, inject } from '@angular/core';
import { Toast, ToastService } from '../../../core/services/toast.service';
import { Icon, NombreIcono } from '../icon/icon';

const ICONOS: Record<Toast['tipo'], NombreIcono> = { exito: 'check', error: 'alerta', info: 'info' };

/** Muestra los mensajes de ToastService. La región viva existe siempre para que se anuncien. */
@Component({
  selector: 'app-toast-container',
  imports: [Icon],
  template: `
    <div class="pila" role="status" aria-live="polite" aria-atomic="false">
      @for (t of toasts.mensajes(); track t.id) {
        <div class="toast" [class]="'toast--' + t.tipo">
          <app-icon [nombre]="iconos[t.tipo]" />
          <p>{{ t.texto }}</p>
          <button type="button" (click)="toasts.cerrar(t.id)" aria-label="Cerrar mensaje">
            <app-icon nombre="cerrar" [tam]="18" />
          </button>
        </div>
      }
    </div>
  `,
  styleUrl: './toast-container.scss',
})
export class ToastContainer {
  protected readonly toasts = inject(ToastService);
  protected readonly iconos = ICONOS;
}
