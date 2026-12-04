// Piezas comunes de las pestañas de reclamos.
import { Caso } from '../../core/models/models';
import { OpcionesConfirmacion } from '../../shared/components/confirm-dialog/confirm-dialog';

/** Los casos en curso van antes que los cerrados; dentro de cada grupo se conserva el orden. */
export function enCursoPrimero(casos: readonly Caso[]): Caso[] {
  return [...casos].sort((a, b) => Number(a.estado === 'cerrado') - Number(b.estado === 'cerrado'));
}

export const OPCIONES_REPORTE: OpcionesConfirmacion = {
  titulo: 'Reportar un problema',
  texto: 'La administración revisará el caso y tomará una decisión. La otra persona sabrá que hay un reporte.',
  confirmar: 'Enviar reporte',
  peligro: true,
  motivo: { etiqueta: '¿Qué pasó?', minimo: 10 },
};
