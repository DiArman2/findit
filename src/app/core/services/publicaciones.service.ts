import { computed, inject, Injectable, Injector, signal } from '@angular/core';
import { PUBLICACIONES } from '../data/mock-data';
import { CoincidenciaVista, NuevaPublicacion, Publicacion } from '../models/models';
import { AuthService } from './auth.service';
import { ContactosService } from './contactos.service';
import { CasosService } from './casos.service';
import { CoincidenciasService } from './coincidencias.service';
import { NotificacionesService } from './notificaciones.service';
import { ahoraISO, siguienteId, StorageService } from './storage.service';

/** Destino del aviso que recibe la administración por cada publicación nueva. */
function enlaceModeracion(id: number): string {
  return `/admin?tab=moderacion&publicacion=${id}#publicacion-${id}`;
}

/** Texto de ese aviso. Moderación lo usa también para reconocer las publicaciones aún no revisadas. */
export function mensajeNuevaPublicacion(p: Pick<Publicacion, 'titulo' | 'tipo'>): string {
  return `Nueva publicación: "${p.titulo}" (${p.tipo})`;
}

/**
 * Publicaciones (RF01, RF02, RF03, RF06, RF07, RF10) y moderación (CU12).
 *
 * Las publicaciones nuevas y editadas requieren aprobación previa.
 * La administración puede retirar contenido no apto o sensible (moderación).
 * Los permisos se validan AQUÍ y no solo en la interfaz, para que sigan valiendo con una API real.
 *
 *  - todas / activas  -> GET    /api/publicaciones
 *  - obtener          -> GET    /api/publicaciones/{id}
 *  - crear            -> POST   /api/publicaciones
 *  - actualizar       -> PUT    /api/publicaciones/{id}
 *  - eliminar         -> DELETE /api/publicaciones/{id}
 */
@Injectable({ providedIn: 'root' })
export class PublicacionesService {
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);
  private readonly coincidencias = inject(CoincidenciasService);
  private readonly notificaciones = inject(NotificacionesService);
  private readonly injector = inject(Injector);

  private readonly lista = signal<Publicacion[]>(this.storage.leer('publicaciones', PUBLICACIONES));

  readonly todas = this.lista.asReadonly();
  /** Solo las vigentes se muestran en el explorador. */
  readonly activas = computed(() => this.lista().filter((p) => p.estado === 'activa'));
  readonly mias = computed(() => {
    const u = this.auth.usuarioActual();
    return u ? this.lista().filter((p) => p.usuarioId === u.id) : [];
  });

  constructor() {
    this.coincidencias.inicializar(this.lista());
  }

  /** CasosService depende de este servicio; se obtiene después para evitar la dependencia circular. */
  private get casos(): CasosService {
    return this.injector.get(CasosService);
  }

  obtener(id: number): Publicacion | undefined {
    return this.lista().find((p) => p.id === id);
  }

  esAutor(p: Publicacion): boolean {
    return this.auth.usuarioActual()?.id === p.usuarioId;
  }

  /**
   * Respuesta correcta de verificación: la ve quien encontró el objeto. La administración solo
   * mientras haya un reporte sin resolver sobre esa publicación.
   */
  respuestaPrivada(id: number): string | undefined {
    const p = this.obtener(id);
    if (!p) return undefined;
    const porReporte =
      this.auth.esAdmin() && this.casos.reportados().some((c) => c.publicacionId === id);
    return this.esAutor(p) || porReporte ? p.respuestaVerificacion : undefined;
  }

  crear(datos: NuevaPublicacion): Publicacion {
    const u = this.auth.usuarioActual();
    if (!u) throw new Error('Debes iniciar sesión para publicar.');
    if (u.rol === 'admin') throw new Error('La administración modera, no publica objetos.');
    this.validar(datos);

    const nueva: Publicacion = {
      ...this.limpiar(datos),
      id: siguienteId(this.lista()),
      usuarioId: u.id,
      estado: 'pendiente',
      creadoEn: ahoraISO(),
    };
    this.persistir([...this.lista(), nueva]);

    // Moderación previa: la administración se entera de cada publicación nueva
    const mensaje = mensajeNuevaPublicacion(nueva);
    for (const adminId of this.auth.idsAdministradores()) {
      if (adminId !== u.id)
        this.notificaciones.notificar(adminId, 'sistema', mensaje, enlaceModeracion(nueva.id));
    }
    return nueva;
  }

  aprobar(id: number): void {
    if (!this.auth.esAdmin()) throw new Error('Solo la administración puede aprobar.');
    const p = this.obtener(id);
    if (!p || p.estado !== 'pendiente') throw new Error('La publicación no está pendiente.');
    this.cambiarEstado(id, 'activa');
    this.coincidencias.sincronizar({ ...p, estado: 'activa' }, this.lista());
    this.notificaciones.notificar(
      p.usuarioId,
      'sistema',
      `Tu publicación "${p.titulo}" fue aprobada.`,
      `/mi-espacio?tab=publicaciones#publicacion-${id}`,
    );
  }

  rechazar(id: number, motivo: string): void {
    if (!this.auth.esAdmin()) throw new Error('Solo la administración puede rechazar.');
    const p = this.obtener(id);
    if (!p || p.estado !== 'pendiente') throw new Error('La publicación no está pendiente.');
    if (!motivo || motivo.trim().length < 5)
      throw new Error('Indica el motivo del rechazo (mínimo 5 caracteres).');
    this.persistir(
      this.lista().map((x) =>
        x.id === id ? { ...x, estado: 'rechazada', motivoModeracion: motivo.trim() } : x,
      ),
    );
    this.notificaciones.notificar(
      p.usuarioId,
      'sistema',
      `Tu publicación "${p.titulo}" fue rechazada. Motivo: ${motivo.trim()}`,
      `/mi-espacio?tab=publicaciones#publicacion-${id}`,
    );
  }

  actualizar(id: number, datos: NuevaPublicacion): void {
    const p = this.obtener(id);
    if (this.auth.esAdmin() || !p || !this.esAutor(p))
      throw new Error('Solo el autor puede editar la publicación.');
    if (p.estado === 'resuelta' || p.estado === 'retirada')
      throw new Error('Una publicación resuelta ya no se puede editar.');
    if (this.casos.tieneActivos(id))
      throw new Error('No se puede editar mientras hay reclamos en curso.');
    this.validar({ ...datos, tipo: p.tipo });

    const editada: Publicacion = {
      ...p,
      ...this.limpiar({ ...datos, tipo: p.tipo }),
      estado: 'pendiente',
      motivoModeracion: undefined,
    };
    this.persistir(this.lista().map((x) => (x.id === id ? editada : x)));
    this.coincidencias.eliminarDePublicacion(id);
    this.avisarPendiente(editada);
  }

  archivar(id: number): void {
    const p = this.obtener(id);
    if (!p || !this.esAutor(p)) throw new Error('Solo el autor puede archivar la publicación.');
    if (p.estado !== 'activa') throw new Error('Solo se archivan las publicaciones activas.');
    if (this.casos.tieneActivos(id))
      throw new Error('No se puede archivar mientras hay reclamos en curso.');
    this.injector.get(ContactosService).cerrarDePublicacion(id);
    this.cambiarEstado(id, 'archivada');
  }

  reactivar(id: number): void {
    const p = this.obtener(id);
    if (!p || !this.esAutor(p)) throw new Error('Solo el autor puede reactivar la publicación.');
    if (p.estado !== 'archivada')
      throw new Error('Solo se reactivan las publicaciones archivadas.');
    this.cambiarEstado(id, 'pendiente');
    this.avisarPendiente(p);
  }

  /** "Ya lo recuperé": quien perdió un objeto lo encontró por otro medio. */
  marcarRecuperado(id: number): void {
    const p = this.obtener(id);
    if (this.auth.esAdmin() || !p || !this.esAutor(p) || p.tipo !== 'perdido')
      throw new Error('Solo quien perdió el objeto puede marcarlo como recuperado.');
    if (p.estado === 'resuelta') return;
    if (p.estado !== 'activa' && p.estado !== 'archivada')
      throw new Error('Solo puedes resolver publicaciones aprobadas.');
    if (this.casos.tieneActivos(id)) throw new Error('Finaliza primero los reclamos en curso.');
    this.injector.get(ContactosService).cerrarDePublicacion(id);
    this.cambiarEstado(id, 'resuelta');
  }

  /**
   * Elimina una publicación.
   *  - El autor puede eliminar la suya si no tiene reclamos en curso.
   *  - La administración puede retirar cualquiera, indicando el motivo (contenido no apto o sensible).
   */
  eliminar(id: number, motivo?: string): void {
    const p = this.obtener(id);
    if (!p) throw new Error('La publicación no existe.');
    const admin = this.auth.esAdmin();
    if (!admin && !this.esAutor(p))
      throw new Error('No tienes permiso para eliminar esta publicación.');

    if (admin) {
      if (!motivo || motivo.trim().length < 5) throw new Error('Indica el motivo del retiro.');
      this.casos.cerrarPorRetiro(id, motivo.trim());
    } else if (this.casos.tieneActivos(id)) {
      throw new Error('No se puede eliminar mientras hay reclamos en curso.');
    }

    this.injector.get(ContactosService).cerrarDePublicacion(id);
    if (admin)
      this.persistir(
        this.lista().map((x) =>
          x.id === id ? { ...x, estado: 'retirada', motivoModeracion: motivo!.trim() } : x,
        ),
      );
    else this.persistir(this.lista().filter((x) => x.id !== id));
    this.coincidencias.eliminarDePublicacion(id);

    if (admin && p.usuarioId !== this.auth.usuarioActual()?.id) {
      this.notificaciones.notificar(
        p.usuarioId,
        'sistema',
        `Tu publicación "${p.titulo}" fue retirada por moderación. Motivo: ${motivo!.trim()}`,
        `/mi-espacio?tab=publicaciones#publicacion-${id}`,
      );
    }
  }

  /** Uso interno de CasosService: marca una publicación como resuelta al completarse una entrega. */
  resolver(id: number): void {
    if (this.auth.esAdmin()) throw new Error('La administración no participa en entregas.');
    const recibido = this.casos
      .todos()
      .some(
        (c) =>
          c.reclamanteId === this.auth.usuarioActual()?.id &&
          c.resultado === 'recibido' &&
          (c.publicacionId === id ||
            this.coincidencias.dePublicacion(id).some((m) => m.id === c.coincidenciaId)),
      );
    if (!recibido) throw new Error('Debes confirmar la recepción en un caso.');
    this.injector.get(ContactosService).cerrarDePublicacion(id);
    this.cambiarEstado(id, 'resuelta');
  }

  /**
   * Coincidencias visibles de una publicación: no descartadas y con la otra publicación vigente
   * (las confirmadas se muestran siempre). Ordenadas por puntaje.
   */
  coincidenciasDe(pubId: number): CoincidenciaVista[] {
    const p = this.obtener(pubId);
    if (!p || (p.estado !== 'activa' && p.estado !== 'resuelta')) return [];
    return this.coincidencias
      .dePublicacion(pubId)
      .filter((c) => c.estado !== 'descartada')
      .map((c) => ({
        coincidencia: c,
        publicacion: this.obtener(c.pubPerdidoId === pubId ? c.pubEncontradoId : c.pubPerdidoId),
      }))
      .filter((v): v is CoincidenciaVista => !!v.publicacion)
      .filter(
        (v) =>
          v.publicacion.estado === 'activa' ||
          (v.coincidencia.estado === 'confirmada' && v.publicacion.estado === 'resuelta'),
      )
      .sort((a, b) => b.coincidencia.puntaje - a.coincidencia.puntaje);
  }

  private avisarPendiente(p: Publicacion): void {
    for (const id of this.auth.idsAdministradores())
      this.notificaciones.notificar(id, 'sistema', mensajeNuevaPublicacion(p), enlaceModeracion(p.id));
  }

  private cambiarEstado(id: number, estado: Publicacion['estado']): void {
    this.persistir(this.lista().map((x) => (x.id === id ? { ...x, estado } : x)));
  }

  /** Reglas de negocio de la publicación (se repiten en el servicio por si el formulario se evita). */
  private validar(d: NuevaPublicacion): void {
    if (!d.titulo?.trim() || d.titulo.trim().length < 5)
      throw new Error('El título debe tener al menos 5 caracteres.');
    if (!d.descripcion?.trim() || d.descripcion.trim().length < 15)
      throw new Error('La descripción debe tener al menos 15 caracteres.');
    if (!d.categoriaId || !d.lugarId) throw new Error('Selecciona una categoría y un lugar.');
    if (d.imagen && !d.textoAlt?.trim())
      throw new Error('Describe la imagen con un texto alternativo.');
    if (d.tipo === 'encontrado') {
      if (!d.lugarResguardo?.trim()) throw new Error('Indica dónde queda el objeto.');
      if (!d.preguntaVerificacion?.trim() || d.preguntaVerificacion.trim().length < 5)
        throw new Error('Escribe una pregunta de verificación.');
      if (!d.respuestaVerificacion?.trim() || d.respuestaVerificacion.trim().length < 2)
        throw new Error('Escribe la respuesta correcta de la pregunta de verificación.');
    }
  }

  /** Los reportes de pérdida no llevan datos de hallazgo. */
  private limpiar(d: NuevaPublicacion): NuevaPublicacion {
    const base = { ...d, titulo: d.titulo.trim(), descripcion: d.descripcion.trim() };
    if (d.tipo === 'perdido') {
      return {
        ...base,
        lugarResguardo: undefined,
        preguntaVerificacion: undefined,
        respuestaVerificacion: undefined,
      };
    }
    return {
      ...base,
      lugarResguardo: d.lugarResguardo!.trim(),
      preguntaVerificacion: d.preguntaVerificacion!.trim(),
      respuestaVerificacion: d.respuestaVerificacion!.trim(),
    };
  }

  private persistir(lista: Publicacion[]): void {
    this.lista.set(lista);
    this.storage.guardar('publicaciones', lista);
  }
}
