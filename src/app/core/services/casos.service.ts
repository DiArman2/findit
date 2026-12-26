import { computed, inject, Injectable, signal } from '@angular/core';
import { CASOS } from '../data/mock-data';
import {
  Caso,
  Contacto,
  EstadoCaso,
  ETIQUETAS_ESTADO_CASO,
  Publicacion,
  ResultadoCaso,
} from '../models/models';
import { similitudRespuesta } from '../utils/matching';
import { AuthService } from './auth.service';
import { ContactosService } from './contactos.service';
import { CoincidenciasService } from './coincidencias.service';
import { NotificacionesService } from './notificaciones.service';
import { PublicacionesService } from './publicaciones.service';
import { ahoraISO, siguienteId, StorageService } from './storage.service';

/** Pestañas de Mi espacio a las que llevan los avisos: la de quien reclama y la de quien encontró. */
function enlaceCaso(id: number, tab: 'reclamos' | 'recibidos'): string {
  return `/mi-espacio?tab=${tab}#caso-${id}`;
}

/** Transiciones permitidas del ciclo de un reclamo. */
export const TRANSICIONES: Record<EstadoCaso, EstadoCaso[]> = {
  abierto: ['confirmada', 'cerrado'],
  confirmada: ['entregado', 'cerrado'],
  entregado: ['cerrado'],
  cerrado: [],
};

export const ESTADOS_ACTIVOS: EstadoCaso[] = ['abierto', 'confirmada', 'entregado'];
/** Un reclamo sin respuesta de quien encontró el objeto se cierra solo a los 7 días. */
export const DIAS_EXPIRACION = 7;

/**
 * Reclamos entre usuarios (RF08, RF09) — CU07, CU10, CU11.
 *
 * Quien ENCONTRÓ el objeto verifica al reclamante comparando su respuesta con la correcta
 * y decide aceptar o rechazar. La administración solo interviene si alguien reporta un problema.
 *
 *  - reclamar       -> POST  /api/publicaciones/{id}/reclamos
 *  - todos / mios   -> GET   /api/casos
 *  - aceptar, rechazar, marcarEntregado, confirmarRecepcion -> PATCH /api/casos/{id}/estado
 */
@Injectable({ providedIn: 'root' })
export class CasosService {
  private readonly contactos = inject(ContactosService);
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);
  private readonly publicaciones = inject(PublicacionesService);
  private readonly coincidencias = inject(CoincidenciasService);
  private readonly notificaciones = inject(NotificacionesService);

  private readonly lista = signal<Caso[]>(this.storage.leer('casos', CASOS));

  readonly todos = computed(() =>
    [...this.lista()].sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn) || b.id - a.id),
  );
  /** Reclamos que yo hice. */
  readonly mios = computed(() => {
    const u = this.auth.usuarioActual();
    return u ? this.todos().filter((c) => c.reclamanteId === u.id) : [];
  });
  /** Reclamos sobre los objetos que yo encontré. */
  readonly recibidos = computed(() => {
    const u = this.auth.usuarioActual();
    if (!u) return [];
    return this.todos().filter((c) => this.quienEncontro(c) === u.id);
  });
  /** Reportes sin resolver (vista de la administración). */
  readonly reportados = computed(() =>
    this.todos().filter((c) => c.reporte && !c.reporte.resolucion),
  );

  constructor() {
    this.expirarVencidos();
  }

  dePublicacion(publicacionId: number): Caso[] {
    return this.todos().filter((c) => c.publicacionId === publicacionId);
  }

  /** Una publicación con reclamos en curso no puede editarse, archivarse ni eliminarse. */
  tieneActivos(publicacionId: number): boolean {
    return this.lista().some(
      (c) => c.publicacionId === publicacionId && ESTADOS_ACTIVOS.includes(c.estado),
    );
  }

  /** Un usuario solo puede reclamar una vez cada objeto (salvo que su reclamo haya expirado sin respuesta). */
  yaReclamo(publicacionId: number): boolean {
    const u = this.auth.usuarioActual();
    return (
      !!u &&
      this.lista().some(
        (c) =>
          c.publicacionId === publicacionId &&
          c.reclamanteId === u.id &&
          c.resultado !== 'expirado',
      )
    );
  }

  /** Reclamo del usuario actual sobre una publicación (el más reciente). */
  miReclamoSobre(publicacionId: number): Caso | undefined {
    const u = this.auth.usuarioActual();
    return u
      ? this.todos().find((c) => c.publicacionId === publicacionId && c.reclamanteId === u.id)
      : undefined;
  }

  /** Quien perdió algo puede tener una coincidencia guardada con este hallazgo. */
  private coincidenciaDelReclamante(reclamanteId: number, publicacionId: number) {
    return this.publicaciones
      .todas()
      .filter((p) => p.usuarioId === reclamanteId && p.tipo === 'perdido' && p.estado === 'activa')
      .map((p) => this.coincidencias.entre(p.id, publicacionId))
      .find((c) => !!c && c.estado !== 'descartada');
  }

  quienEncontro(caso: Caso): number | undefined {
    return caso.encontradoPorId ?? this.publicaciones.obtener(caso.publicacionId)?.usuarioId;
  }

  desdeContacto(contactoId: number): Caso {
    const contacto = this.contactos.paraConversion(contactoId);
    const existente = this.lista().find((c) => c.contactoId === contactoId);
    if (existente) return existente;
    const pub = this.publicaciones.obtener(contacto.publicacionId)!;
    const dueno = pub.tipo === 'perdido' ? pub.usuarioId : contacto.emisorId;
    const encontro = pub.tipo === 'encontrado' ? pub.usuarioId : contacto.emisorId;
    if (
      this.lista().some(
        (c) =>
          c.publicacionId === pub.id &&
          c.reclamanteId === dueno &&
          this.quienEncontro(c) === encontro &&
          c.estado !== 'cerrado',
      )
    )
      throw new Error('Ya existe un caso entre estas partes.');
    const ahora = ahoraISO();
    const caso: Caso = {
      id: siguienteId(this.lista()),
      publicacionId: pub.id,
      reclamanteId: dueno,
      encontradoPorId: encontro,
      contactoId,
      respuesta: contacto.mensajes.filter((m) => m.emisorId === dueno).at(-1)?.contenido ?? '',
      coincidenciaId:
        pub.tipo === 'encontrado' ? this.coincidenciaDelReclamante(dueno, pub.id)?.id : undefined,
      estado: 'abierto',
      historial: [
        {
          estado: 'abierto',
          fecha: ahora,
          nota: 'Contacto aceptado por ambas partes. Verificación pendiente.',
        },
      ],
      creadoEn: ahora,
      actualizadoEn: ahora,
    };
    this.persistir([...this.lista(), caso]);
    this.notificaciones.notificar(
      dueno,
      'caso',
      'Contacto aceptado. Completa la verificación del objeto.',
      enlaceCaso(caso.id, 'reclamos'),
    );
    this.notificaciones.notificar(
      encontro,
      'caso',
      'Revisa la verificación del dueño antes de aceptar la entrega.',
      enlaceCaso(caso.id, 'recibidos'),
    );
    return caso;
  }

  responderVerificacion(id: number, respuesta: string): void {
    const { caso } = this.cargar(id);
    if (
      this.auth.esAdmin() ||
      this.auth.usuarioActual()?.id !== caso.reclamanteId ||
      caso.estado !== 'abierto'
    )
      throw new Error('Solo el dueño puede responder un caso abierto.');
    if (respuesta.trim().length < 2 || respuesta.trim().length > 2000)
      throw new Error('Describe detalles del objeto (2 a 2000 caracteres).');
    this.persistir(
      this.lista().map((c) =>
        c.id === id ? { ...c, respuesta: respuesta.trim(), actualizadoEn: ahoraISO() } : c,
      ),
    );
    this.notificaciones.notificar(
      this.quienEncontro(caso)!,
      'caso',
      'El dueño envió detalles para verificar el objeto.',
      enlaceCaso(caso.id, 'recibidos'),
    );
  }

  cerrarPorContactoReportado(id: number, motivo: string): void {
    if (!this.auth.esAdmin()) throw new Error('Solo la administración resuelve reportes.');
    if (
      !this.contactos
        .reportados()
        .some((c) => c.casoId === id && c.reporte && !c.reporte.resolucion)
    )
      throw new Error('El contacto no tiene un reporte pendiente.');
    if (motivo.trim().length < 5) throw new Error('Indica una decisión.');
    const { caso } = this.cargar(id);
    if (caso.estado !== 'cerrado')
      this.aplicar(caso, 'cerrado', { resultado: 'moderacion', motivo });
  }

  reclamar(publicacionId: number, respuesta: string): Caso {
    const u = this.auth.usuarioActual();
    const pub = this.publicaciones.obtener(publicacionId);
    if (!u) throw new Error('Debes iniciar sesión para reclamar.');
    if (u.rol === 'admin') throw new Error('Los administradores no pueden reclamar objetos.');
    if (!pub || pub.tipo !== 'encontrado' || pub.estado !== 'activa')
      throw new Error('La publicación no admite reclamos.');
    if (pub.usuarioId === u.id) throw new Error('No puedes reclamar un objeto que tú publicaste.');
    if (this.yaReclamo(publicacionId)) throw new Error('Ya reclamaste este objeto.');
    if (!respuesta || respuesta.trim().length < 2)
      throw new Error('Responde la pregunta de verificación.');

    const coincidencia = this.coincidenciaDelReclamante(u.id, pub.id);
    const ahora = ahoraISO();
    const caso: Caso = {
      id: siguienteId(this.lista()),
      publicacionId,
      reclamanteId: u.id,
      coincidenciaId: coincidencia?.id,
      respuesta: respuesta.trim(),
      estado: 'abierto',
      historial: [{ estado: 'abierto', fecha: ahora }],
      creadoEn: ahora,
      actualizadoEn: ahora,
    };
    this.persistir([...this.lista(), caso]);

    this.notificaciones.notificar(
      pub.usuarioId,
      'caso',
      `${u.nombre} cree que "${pub.titulo}" es suyo. Revisa su respuesta y decide si aceptarla.`,
      enlaceCaso(caso.id, 'recibidos'),
    );
    this.notificaciones.notificar(
      u.id,
      'caso',
      `Enviaste tu reclamo por "${pub.titulo}". Quien lo encontró revisará tu respuesta.`,
      enlaceCaso(caso.id, 'reclamos'),
    );
    return caso;
  }

  /** Porcentaje de parecido entre la respuesta del reclamante y la correcta. Solo es una pista. */
  pistaRespuesta(casoId: number): number | null {
    const caso = this.obtener(casoId);
    const pub = caso && this.publicaciones.obtener(caso.publicacionId);
    if (!caso || !pub || pub.tipo !== 'encontrado' || !this.esQuienEncontro(caso)) return null;
    return similitudRespuesta(pub.respuestaVerificacion ?? '', caso.respuesta);
  }

  /** Quien encontró el objeto acepta el reclamo: se revelan los contactos de ambas partes. */
  aceptar(casoId: number): void {
    const { caso, pub } = this.cargar(casoId);
    this.exigirQuienEncontro(caso);
    this.exigirTransicion(caso, 'confirmada');
    if (!caso.respuesta.trim())
      throw new Error('El dueño debe enviar detalles para verificar el objeto.');
    if (pub.estado !== 'activa') throw new Error('La publicación ya no está activa.');
    const otro = this.dePublicacion(pub.id).find(
      (c) => c.id !== caso.id && (c.estado === 'confirmada' || c.estado === 'entregado'),
    );
    if (otro) throw new Error('Ya confirmaste a otra persona para este objeto.');

    this.aplicar(caso, 'confirmada');
    if (caso.coincidenciaId) this.coincidencias.cambiarEstado(caso.coincidenciaId, 'confirmada');
    this.notificaciones.notificar(
      caso.reclamanteId,
      'caso',
      `¡Tu respuesta fue aceptada! Ya puedes ver el contacto de quien encontró "${pub.titulo}" para coordinar la entrega.`,
      enlaceCaso(caso.id, 'reclamos'),
    );
  }

  rechazar(casoId: number, motivo?: string): void {
    const { caso, pub } = this.cargar(casoId);
    this.exigirQuienEncontro(caso);
    this.exigirTransicion(caso, 'cerrado');
    if (caso.estado !== 'abierto')
      throw new Error('Solo se rechazan reclamos que aún no fueron aceptados.');

    this.aplicar(caso, 'cerrado', { resultado: 'rechazado', motivo: motivo?.trim() || undefined });
    this.notificaciones.notificar(
      caso.reclamanteId,
      'caso',
      `Tu reclamo por "${pub.titulo}" no fue aceptado: la respuesta no coincide.${motivo?.trim() ? ` Nota: ${motivo.trim()}` : ''}`,
      enlaceCaso(caso.id, 'reclamos'),
    );
  }

  /** Quien encontró el objeto indica que ya se lo entregó al dueño. */
  marcarEntregado(casoId: number): void {
    const { caso, pub } = this.cargar(casoId);
    this.exigirQuienEncontro(caso);
    this.exigirTransicion(caso, 'entregado');
    this.aplicar(caso, 'entregado');
    this.notificaciones.notificar(
      caso.reclamanteId,
      'caso',
      `Quien encontró "${pub.titulo}" indica que ya te lo entregó. Confirma que lo recibiste para cerrar el caso.`,
      enlaceCaso(caso.id, 'reclamos'),
    );
  }

  /** El dueño confirma que recibió el objeto: se cierra el ciclo completo. */
  confirmarRecepcion(casoId: number): void {
    const { caso, pub } = this.cargar(casoId);
    const u = this.auth.usuarioActual();
    if (!u || u.rol !== 'usuario' || u.id !== caso.reclamanteId)
      throw new Error('Solo quien reclamó el objeto puede confirmar la recepción.');
    this.exigirTransicion(caso, 'cerrado');
    if (caso.estado !== 'entregado') throw new Error('El objeto aún no figura como entregado.');

    this.aplicar(caso, 'cerrado', {
      resultado: 'recibido',
      nota: 'El dueño confirmó que recibió el objeto.',
    });
    this.publicaciones.resolver(pub.id);
    if (caso.coincidenciaId) {
      const c = this.coincidencias.todas().find((x) => x.id === caso.coincidenciaId);
      if (c) this.publicaciones.resolver(c.pubPerdidoId);
    }

    // Los demás reclamos sobre el mismo objeto se cierran con su motivo
    this.dePublicacion(pub.id)
      .filter((c) => c.id !== caso.id && ESTADOS_ACTIVOS.includes(c.estado))
      .forEach((otro) => {
        this.aplicar(otro, 'cerrado', {
          resultado: 'otro_entregado',
          motivo: 'El objeto fue entregado a otra persona que acreditó ser su dueña.',
        });
        this.notificaciones.notificar(
          otro.reclamanteId,
          'caso',
          `Tu reclamo por "${pub.titulo}" se cerró: el objeto fue entregado a otra persona.`,
          enlaceCaso(otro.id, 'reclamos'),
        );
      });

    this.notificaciones.notificar(
      this.quienEncontro(caso)!,
      'caso',
      `"${pub.titulo}" volvió a su dueño. ¡Gracias por ayudar!`,
      enlaceCaso(caso.id, 'recibidos'),
    );
  }

  /** Cualquiera de las dos partes puede reportar un problema: ahí interviene la administración. */
  reportar(casoId: number, motivo: string): void {
    const { caso, pub } = this.cargar(casoId);
    const u = this.auth.usuarioActual();
    const esParte = !!u && (u.id === caso.reclamanteId || u.id === this.quienEncontro(caso));
    if (!u || u.rol !== 'usuario' || !esParte)
      throw new Error('Solo quienes participan en el caso pueden reportarlo.');
    if (caso.estado !== 'confirmada' && caso.estado !== 'entregado')
      throw new Error('Solo se reportan casos con contacto habilitado.');
    if (caso.reporte && !caso.reporte.resolucion)
      throw new Error('Este caso ya tiene un reporte en revisión.');
    if (!motivo || motivo.trim().length < 10)
      throw new Error('Describe el problema (mínimo 10 caracteres).');

    this.persistir(
      this.lista().map((c) =>
        c.id === casoId
          ? {
              ...c,
              reporte: { porId: u.id, motivo: motivo.trim(), fecha: ahoraISO() },
              actualizadoEn: ahoraISO(),
            }
          : c,
      ),
    );
    this.auth
      .idsAdministradores()
      .forEach((id) =>
        this.notificaciones.notificar(
          id,
          'sistema',
          `Reporte en el caso de "${pub.titulo}": ${motivo.trim()}`,
          `/admin?tab=reportes&caso=${caso.id}#caso-${caso.id}`,
        ),
      );
    const otraParte = u.id === caso.reclamanteId ? this.quienEncontro(caso)! : caso.reclamanteId;
    this.notificaciones.notificar(
      otraParte,
      'caso',
      `Se reportó un problema en el caso de "${pub.titulo}". La administración lo revisará.`,
      otraParte === this.quienEncontro(caso) ? enlaceCaso(caso.id, 'recibidos') : enlaceCaso(caso.id, 'reclamos'),
    );
  }

  /**
   * La administración cierra un caso reportado dejando constancia de su decisión.
   * Si el caso ya estaba cerrado solo se guarda la decisión: su estado y resultado no cambian.
   */
  resolverReporte(casoId: number, nota: string): void {
    const { caso, pub } = this.cargar(casoId);
    if (!this.auth.esAdmin()) throw new Error('Solo la administración puede resolver reportes.');
    if (!caso.reporte || caso.reporte.resolucion)
      throw new Error('El caso no tiene un reporte pendiente.');
    if (!nota || nota.trim().length < 5) throw new Error('Escribe la decisión tomada.');

    this.persistir(
      this.lista().map((c) =>
        c.id === casoId ? { ...c, reporte: { ...c.reporte!, resolucion: nota.trim() } } : c,
      ),
    );
    const yaCerrado = caso.estado === 'cerrado';
    if (!yaCerrado) this.aplicar(caso, 'cerrado', { resultado: 'moderacion', motivo: nota.trim() });
    [caso.reclamanteId, this.quienEncontro(caso)!].forEach((id) =>
      this.notificaciones.notificar(
        id,
        'caso',
        `La administración ${yaCerrado ? 'resolvió el reporte' : 'cerró el caso'} de "${pub.titulo}". Decisión: ${nota.trim()}`,
        id === this.quienEncontro(caso) ? enlaceCaso(caso.id, 'recibidos') : enlaceCaso(caso.id, 'reclamos'),
      ),
    );
  }

  /** Cierra los reclamos de una publicación retirada por moderación y da por resueltos sus reportes pendientes. */
  cerrarPorRetiro(publicacionId: number, motivo: string): void {
    if (!this.auth.esAdmin())
      throw new Error('Solo la administración puede retirar publicaciones.');
    this.persistir(
      this.lista().map((c) =>
        c.publicacionId === publicacionId && c.reporte && !c.reporte.resolucion
          ? {
              ...c,
              reporte: {
                ...c.reporte,
                resolucion: `Publicación retirada por moderación: ${motivo}`,
              },
            }
          : c,
      ),
    );
    this.dePublicacion(publicacionId)
      .filter((c) => ESTADOS_ACTIVOS.includes(c.estado))
      .forEach((c) => {
        this.aplicar(c, 'cerrado', { resultado: 'moderacion', motivo });
        this.notificaciones.notificar(
          c.reclamanteId,
          'caso',
          `Tu reclamo se cerró porque la publicación fue retirada por moderación. Motivo: ${motivo}`,
          enlaceCaso(c.id, 'reclamos'),
        );
      });
  }

  /** Cierra los reclamos abiertos que llevan más de 7 días sin respuesta. */
  expirarVencidos(ahora: Date = new Date()): number {
    const limite = ahora.getTime() - DIAS_EXPIRACION * 86_400_000;
    const vencidos = this.lista().filter(
      (c) => c.estado === 'abierto' && new Date(c.creadoEn).getTime() < limite,
    );
    vencidos.forEach((c) => {
      const pub = this.publicaciones.obtener(c.publicacionId);
      this.aplicar(c, 'cerrado', {
        resultado: 'expirado',
        motivo: `Sin respuesta en ${DIAS_EXPIRACION} días.`,
      });
      this.notificaciones.notificar(
        c.reclamanteId,
        'caso',
        `Tu reclamo por "${pub?.titulo ?? 'el objeto'}" se cerró: no hubo respuesta en ${DIAS_EXPIRACION} días. Puedes volver a reclamarlo.`,
        enlaceCaso(c.id, 'reclamos'),
      );
    });
    return vencidos.length;
  }

  /**
   * Contacto de la otra parte. Solo se revela a quienes participan en un caso ya aceptado
   * (confirmado o entregado): un desconocido nunca ve datos de contacto.
   */
  contactoContraparte(casoId: number): Contacto | null {
    const caso = this.obtener(casoId);
    const pub = caso && this.publicaciones.obtener(caso.publicacionId);
    const u = this.auth.usuarioActual();
    if (!caso || !pub || !u || u.rol !== 'usuario') return null;
    if (caso.estado !== 'confirmada' && caso.estado !== 'entregado') return null;
    if (u.id === caso.reclamanteId) return this.auth.contactoDe(this.quienEncontro(caso)!);
    if (u.id === this.quienEncontro(caso)) return this.auth.contactoDe(caso.reclamanteId);
    return null;
  }

  obtener(id: number): Caso | undefined {
    return this.lista().find((c) => c.id === id);
  }

  // ---------- internos ----------

  private cargar(casoId: number): { caso: Caso; pub: Publicacion } {
    const caso = this.obtener(casoId);
    if (!caso) throw new Error('Caso no encontrado.');
    const pub = this.publicaciones.obtener(caso.publicacionId);
    if (!pub) throw new Error('La publicación del caso ya no existe.');
    return { caso, pub };
  }

  private esQuienEncontro(caso: Caso): boolean {
    return (
      !this.auth.esAdmin() &&
      !!this.auth.usuarioActual() &&
      this.auth.usuarioActual()?.id === this.quienEncontro(caso)
    );
  }

  private exigirQuienEncontro(caso: Caso): void {
    if (!this.esQuienEncontro(caso))
      throw new Error('Solo quien encontró el objeto puede hacer esto.');
  }

  private exigirTransicion(caso: Caso, nuevo: EstadoCaso): void {
    if (!TRANSICIONES[caso.estado].includes(nuevo)) {
      throw new Error(
        `No se puede pasar de "${ETIQUETAS_ESTADO_CASO[caso.estado]}" a "${ETIQUETAS_ESTADO_CASO[nuevo]}".`,
      );
    }
  }

  private aplicar(
    caso: Caso,
    nuevo: EstadoCaso,
    extra: { resultado?: ResultadoCaso; motivo?: string; nota?: string } = {},
  ): void {
    const ahora = ahoraISO();
    const actual = this.obtener(caso.id) ?? caso;
    const actualizado: Caso = {
      ...actual,
      estado: nuevo,
      resultado: extra.resultado ?? actual.resultado,
      motivo: extra.motivo ?? actual.motivo,
      historial: [
        ...actual.historial,
        { estado: nuevo, fecha: ahora, nota: extra.nota ?? extra.motivo },
      ],
      actualizadoEn: ahora,
    };
    this.persistir(this.lista().map((c) => (c.id === caso.id ? actualizado : c)));
    if (nuevo === 'cerrado' && caso.contactoId) this.contactos.cerrarDeCaso(caso.contactoId);
  }

  private persistir(lista: Caso[]): void {
    this.lista.set(lista);
    this.storage.guardar('casos', lista);
  }
}
