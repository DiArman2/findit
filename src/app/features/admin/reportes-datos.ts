import { computed, inject } from '@angular/core';
import { Caso, Publicacion } from '../../core/models/models';
import { CasosService } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';

export interface FilaReporte {
  caso: Caso;
  /** Puede faltar: se retiró o su autor la eliminó después de cerrarse el caso. */
  pub?: Publicacion;
}

/**
 * Reportes pendientes y atendidos. Si el autor elimina la publicación de un caso ya cerrado, su reporte
 * no se puede resolver (el servicio lo rechaza): se lista con los atendidos y no queda pendiente para siempre.
 */
export function inyectarReportes() {
  const casos = inject(CasosService);
  const pubs = inject(PublicacionesService);
  const filas = computed<FilaReporte[]>(() =>
    casos
      .todos()
      .filter((c) => c.reporte)
      .map((caso) => ({ caso, pub: pubs.obtener(caso.publicacionId) })),
  );
  const pendiente = (f: FilaReporte) => !f.caso.reporte!.resolucion && !!f.pub;
  return {
    pendientes: computed(() => filas().filter(pendiente)),
    atendidos: computed(() => filas().filter((f) => !pendiente(f))),
  };
}
