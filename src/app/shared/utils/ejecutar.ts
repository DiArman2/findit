import { inject } from '@angular/core';
import { StorageService } from '../../core/services/storage.service';
import { ToastService } from '../../core/services/toast.service';

/**
 * Ejecuta una acción de un servicio y muestra el resultado: su mensaje de éxito, el error que lance
 * o el aviso de que el navegador no pudo guardar. Devuelve si la acción se aplicó.
 */
export function inyectarEjecutor(): (accion: () => void, exito: string) => boolean {
  const toasts = inject(ToastService);
  const storage = inject(StorageService);
  return (accion, exito) => {
    try {
      accion();
    } catch (e) {
      toasts.mostrar(e instanceof Error ? e.message : 'No se pudo completar la acción.', 'error', 6000);
      return false;
    }
    if (storage.falloGuardado()) toasts.mostrar('El navegador no pudo guardar los cambios.', 'error', 6000);
    else toasts.mostrar(exito);
    return true;
  };
}
