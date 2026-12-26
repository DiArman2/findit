// Modelo de datos de FindIt (Tabla 7 del informe, adaptado: la verificación la hace
// quien encontró el objeto, no la administración).

export type TipoPublicacion = 'perdido' | 'encontrado';
/** pendiente → activa | rechazada; activa → archivada | retirada | resuelta. Editar o reactivar requiere nueva aprobación. */
export type EstadoPublicacion =
  'pendiente' | 'rechazada' | 'retirada' | 'activa' | 'archivada' | 'resuelta';
/**
 * Ciclo de un reclamo:
 * abierto → confirmada (acepta quien encontró) → entregado → cerrado (el dueño confirma la recepción)
 * abierto → cerrado (rechazado o expirado)
 */
export type EstadoCaso = 'abierto' | 'confirmada' | 'entregado' | 'cerrado';
/** Cómo terminó un caso cerrado. */
export type ResultadoCaso = 'recibido' | 'rechazado' | 'expirado' | 'otro_entregado' | 'moderacion';
export type Rol = 'usuario' | 'admin';
export type TipoNotificacion = 'coincidencia' | 'caso' | 'sistema';
export type EstadoCoincidencia = 'sugerida' | 'descartada' | 'confirmada';

export interface Usuario {
  id: number;
  nombre: string;
  correo: string;
  /** Hash simulado. En la API real el servidor guardará clave_hash (bcrypt o similar). */
  claveHash: string;
  rol: Rol;
  /** Teléfono opcional: solo se muestra a la otra parte cuando un reclamo es aceptado. */
  telefono?: string;
  creadoEn: string;
}

export interface Categoria {
  id: number;
  nombre: string;
  /** Nombre del ícono SVG (ver shared/components/icon). */
  icono: string;
}

export interface Lugar {
  id: number;
  nombre: string;
  /** Ids de lugares considerados "cercanos" para el motor de coincidencias. */
  cercanos: number[];
}

export interface Publicacion {
  id: number;
  tipo: TipoPublicacion;
  usuarioId: number;
  categoriaId: number;
  lugarId: number;
  titulo: string;
  descripcion: string;
  /** Fecha del evento en formato ISO yyyy-mm-dd. */
  fechaEvento: string;
  imagen?: string;
  textoAlt?: string;
  estado: EstadoPublicacion;
  motivoModeracion?: string;
  /** Solo hallazgos: dónde está el objeto ahora (p. ej. "Lo tengo conmigo", "Lo dejé en Seguridad"). */
  lugarResguardo?: string;
  /** Solo hallazgos: pregunta pública que solo el dueño sabría responder. */
  preguntaVerificacion?: string;
  /** Solo hallazgos: respuesta correcta. PRIVADA: la ve quien encontró el objeto (ver respuestaPrivada). */
  respuestaVerificacion?: string;
  creadoEn: string;
}

export type NuevaPublicacion = Omit<
  Publicacion,
  'id' | 'usuarioId' | 'estado' | 'creadoEn' | 'motivoModeracion'
>;

export interface HistorialCaso {
  estado: EstadoCaso;
  fecha: string;
  nota?: string;
}

export interface ReporteCaso {
  porId: number;
  motivo: string;
  fecha: string;
  /** Nota del administrador al resolver el reporte. */
  resolucion?: string;
}

/** Reclamo de un objeto encontrado (entidad CASO de la Tabla 7). */
export interface Caso {
  id: number;
  /** Publicación perdida o encontrada que originó el caso. */
  publicacionId: number;
  reclamanteId: number;
  /** Responsable del hallazgo; en casos antiguos es el autor de la publicación. */
  encontradoPorId?: number;
  contactoId?: number;
  /** Coincidencia que originó el reclamo (opcional). */
  coincidenciaId?: number;
  /** Respuesta del reclamante a la pregunta de verificación. */
  respuesta: string;
  estado: EstadoCaso;
  resultado?: ResultadoCaso;
  /** Motivo de un rechazo, de una moderación o de un cierre. */
  motivo?: string;
  reporte?: ReporteCaso;
  historial: HistorialCaso[];
  creadoEn: string;
  actualizadoEn: string;
}

export interface Notificacion {
  id: number;
  usuarioId: number;
  tipo: TipoNotificacion;
  mensaje: string;
  enlace?: string;
  leida: boolean;
  creadoEn: string;
}

export interface FiltroPublicaciones {
  tipo: '' | TipoPublicacion;
  categoriaId: number | null;
  lugarId: number | null;
  desde: string;
  hasta: string;
  q: string;
}

export const FILTRO_VACIO: FiltroPublicaciones = {
  tipo: '',
  categoriaId: null,
  lugarId: null,
  desde: '',
  hasta: '',
  q: '',
};

export interface DesgloseCoincidencia {
  categoria: number;
  lugar: number;
  fecha: number;
  texto: number;
}

/** Resultado del cálculo del motor para un candidato. */
export interface CalculoCoincidencia {
  publicacion: Publicacion;
  puntaje: number;
  desglose: DesgloseCoincidencia;
}

/** Entidad COINCIDENCIA persistida: evita avisos repetidos y permite descartar. */
export interface Coincidencia {
  id: number;
  pubPerdidoId: number;
  pubEncontradoId: number;
  puntaje: number;
  desglose: DesgloseCoincidencia;
  estado: EstadoCoincidencia;
  creadoEn: string;
  actualizadoEn: string;
}

/** Coincidencia vista desde una de mis publicaciones. */
export interface CoincidenciaVista {
  coincidencia: Coincidencia;
  /** La publicación del otro lado (la que coincide con la mía). */
  publicacion: Publicacion;
}

/** Datos de contacto que se revelan solo a las dos partes de un caso aceptado. */
export interface Contacto {
  nombre: string;
  correo: string;
  telefono?: string;
}

export const ETIQUETAS_ESTADO_CASO: Record<EstadoCaso, string> = {
  abierto: 'Esperando respuesta',
  confirmada: 'Confirmado',
  entregado: 'Entregado',
  cerrado: 'Cerrado',
};

export const ETIQUETAS_RESULTADO: Record<ResultadoCaso, string> = {
  recibido: 'Objeto recibido',
  rechazado: 'Reclamo rechazado',
  expirado: 'Sin respuesta a tiempo',
  otro_entregado: 'Entregado a otra persona',
  moderacion: 'Cerrado por moderación',
};

export const ETIQUETAS_ESTADO_PUB: Record<EstadoPublicacion, string> = {
  pendiente: 'Pendiente',
  rechazada: 'Rechazada',
  retirada: 'Retirada',
  activa: 'Activa',
  archivada: 'Archivada',
  resuelta: 'Resuelta',
};

export interface MensajeContacto {
  emisorId: number;
  contenido: string;
  creadoEn: string;
}

export interface ContactoPublicacion {
  id: number;
  publicacionId: number;
  emisorId: number;
  receptorId: number;
  estado: 'pendiente' | 'aceptado' | 'rechazado' | 'cerrado';
  mensajes: MensajeContacto[];
  casoId?: number;
  reporte?: ReporteCaso;
  creadoEn: string;
  actualizadoEn: string;
}
