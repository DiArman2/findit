// Piezas comunes de las pestañas de reclamos.
import { Caso } from '../../core/models/models';
import { OpcionesConfirmacion } from '../../shared/components/confirm-dialog/confirm-dialog';

/** Los casos en curso van antes que los cerrados; dentro de cada grupo se conserva el orden. */
export function enCursoPrimero(casos: readonly Caso[]): Caso[] {
  return [...casos].sort((a, b) => Number(a.estado === 'cerrado') - Number(b.estado === 'cerrado'));
}

/** Paso disponible para cada parte, según el estado y los detalles aportados. */
export function siguientePaso(caso: Caso, esDueno: boolean, nombreDueno = 'el dueño') {
  switch (caso.estado) {
    case 'abierto':
      if (caso.respuesta.trim()) {
        return esDueno
          ? { espera: 'Quien encontró el objeto debe revisar tu verificación.' }
          : { accion: 'Revisar la verificación' };
      }
      return esDueno
        ? { accion: 'Enviar detalles de verificación' }
        : { espera: 'El dueño debe enviar detalles para verificar el objeto.' };
    case 'confirmada':
      return esDueno
        ? { espera: 'Coordina la entrega. Quien encontró el objeto debe marcarlo como entregado.' }
        : { accion: 'Marcar como entregado' };
    case 'entregado':
      return esDueno
        ? { accion: 'Confirmar que lo recibí' }
        : { espera: `Esperando que ${nombreDueno} confirme que lo recibió.` };
    case 'cerrado':
      return {};
  }
}

export const OPCIONES_REPORTE: OpcionesConfirmacion = {
  titulo: 'Reportar un problema',
  texto:
    'La administración revisará el caso y tomará una decisión. La otra persona sabrá que hay un reporte.',
  confirmar: 'Enviar reporte',
  peligro: true,
  motivo: { etiqueta: '¿Qué pasó?', minimo: 10 },
};
