import { inject, Injectable, signal } from '@angular/core';
import { Coincidencia, EstadoCoincidencia, Publicacion } from '../models/models';
import { buscarCoincidencias } from '../utils/matching';
import { AuthService } from './auth.service';
import { CatalogosService } from './catalogos.service';
import { NotificacionesService } from './notificaciones.service';
import { ahoraISO, siguienteId, StorageService } from './storage.service';

/**
 * Entidad COINCIDENCIA y aplicación del pseudocódigo del informe:
 * "si puntaje >= 0.6: guardar COINCIDENCIA y notificar a ambos usuarios".
 *
 * Cada par (perdido, encontrado) se guarda una sola vez, así que editar o reactivar una
 * publicación no repite los avisos: solo se notifica cuando aparece un par nuevo.
 * GET /api/publicaciones/{id}/coincidencias
 */
@Injectable({ providedIn: 'root' })
export class CoincidenciasService {
  private readonly storage = inject(StorageService);
  private readonly catalogos = inject(CatalogosService);
  private readonly notificaciones = inject(NotificacionesService);
  private readonly auth = inject(AuthService);

  private readonly yaExistia = this.storage.existe('coincidencias');
  private readonly lista = signal<Coincidencia[]>(this.storage.leer<Coincidencia[]>('coincidencias', []));
  readonly todas = this.lista.asReadonly();

  /** Primera ejecución: calcula las coincidencias de los datos semilla sin generar avisos. */
  inicializar(publicaciones: Publicacion[]): void {
    if (this.yaExistia || this.lista().length) return;
    publicaciones
      .filter((p) => p.tipo === 'perdido')
      .forEach((p) => this.sincronizar(p, publicaciones, false));
  }

  /** Coincidencia guardada entre dos publicaciones (en cualquier orden). */
  entre(idA: number, idB: number): Coincidencia | undefined {
    return this.lista().find(
      (c) =>
        (c.pubPerdidoId === idA && c.pubEncontradoId === idB) ||
        (c.pubPerdidoId === idB && c.pubEncontradoId === idA),
    );
  }

  dePublicacion(pubId: number): Coincidencia[] {
    return this.lista().filter((c) => c.pubPerdidoId === pubId || c.pubEncontradoId === pubId);
  }

  /**
   * Recalcula las coincidencias de una publicación nueva, editada o reactivada.
   * - Pares nuevos: se guardan como "sugerida" y se notifica a ambos autores.
   * - Pares existentes: se actualiza el puntaje, sin volver a notificar.
   * - Sugerencias que ya no superan el umbral (por ejemplo, tras editar): se eliminan.
   */
  sincronizar(p: Publicacion, publicaciones: Publicacion[], notificar = true): void {
    const calculos = buscarCoincidencias(p, publicaciones, [...this.catalogos.lugares]);
    const ahora = ahoraISO();
    let lista = [...this.lista()];
    const vigentes = new Set<number>();

    for (const calc of calculos) {
      const otra = calc.publicacion;
      const perdido = p.tipo === 'perdido' ? p : otra;
      const encontrado = p.tipo === 'encontrado' ? p : otra;
      const existente = lista.find((c) => c.pubPerdidoId === perdido.id && c.pubEncontradoId === encontrado.id);

      if (existente) {
        vigentes.add(existente.id);
        lista = lista.map((c) =>
          c.id === existente.id ? { ...c, puntaje: calc.puntaje, desglose: calc.desglose, actualizadoEn: ahora } : c,
        );
        continue;
      }

      const nueva: Coincidencia = {
        id: siguienteId(lista),
        pubPerdidoId: perdido.id,
        pubEncontradoId: encontrado.id,
        puntaje: calc.puntaje,
        desglose: calc.desglose,
        estado: 'sugerida',
        creadoEn: ahora,
        actualizadoEn: ahora,
      };
      vigentes.add(nueva.id);
      lista.push(nueva);
      if (notificar) this.notificarNuevaCoincidencia(perdido, encontrado, calc.puntaje);
    }

    // Las sugerencias que dejaron de cumplir el umbral se retiran; descartadas y confirmadas se conservan.
    lista = lista.filter(
      (c) => c.estado !== 'sugerida' || vigentes.has(c.id) || (c.pubPerdidoId !== p.id && c.pubEncontradoId !== p.id),
    );
    this.persistir(lista);
  }

  /** Quien perdió el objeto descarta una sugerencia que no le sirve. */
  descartar(id: number, perdido: Publicacion): void {
    const u = this.auth.usuarioActual();
    if (!u || u.id !== perdido.usuarioId) throw new Error('Solo quien perdió el objeto puede descartar la sugerencia.');
    this.cambiarEstado(id, 'descartada');
  }

  cambiarEstado(id: number, estado: EstadoCoincidencia): void {
    this.persistir(this.lista().map((c) => (c.id === id ? { ...c, estado, actualizadoEn: ahoraISO() } : c)));
  }

  eliminarDePublicacion(pubId: number): void {
    this.persistir(this.lista().filter((c) => c.pubPerdidoId !== pubId && c.pubEncontradoId !== pubId));
  }

  /**
   * RF11 — aviso a ambos autores:
   *  - quien PERDIÓ recibe el enlace al hallazgo para compararlo y, si es suyo, reclamarlo;
   *  - quien ENCONTRÓ sabe que el posible dueño ya fue avisado (sin revelarle quién es).
   */
  private notificarNuevaCoincidencia(perdido: Publicacion, encontrado: Publicacion, puntaje: number): void {
    const pct = `${Math.round(puntaje * 100)} %`;
    this.notificaciones.notificar(
      perdido.usuarioId,
      'coincidencia',
      `Alguien encontró algo parecido a tu "${perdido.titulo}": "${encontrado.titulo}" (${pct} de coincidencia). Compáralo y, si es tuyo, reclámalo.`,
      `/objeto/${encontrado.id}`,
    );
    if (encontrado.usuarioId !== perdido.usuarioId) {
      this.notificaciones.notificar(
        encontrado.usuarioId,
        'coincidencia',
        `Tu hallazgo "${encontrado.titulo}" podría coincidir con un reporte de pérdida (${pct}). Si el dueño lo reclama, tú decides si es suyo.`,
        `/objeto/${encontrado.id}`,
      );
    }
  }

  private persistir(lista: Coincidencia[]): void {
    this.lista.set(lista);
    this.storage.guardar('coincidencias', lista);
  }
}
