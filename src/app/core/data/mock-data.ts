// Datos simulados (semilla). Se copian a localStorage la primera vez que se abre la app.
// En la siguiente unidad estos datos vendrán de la API REST.
import { Caso, Categoria, Lugar, Notificacion, Publicacion, Usuario } from '../models/models';

export const CATEGORIAS: Categoria[] = [
  { id: 1, nombre: 'Documentos', icono: 'documento' },
  { id: 2, nombre: 'Electrónicos', icono: 'electronico' },
  { id: 3, nombre: 'Ropa', icono: 'ropa' },
  { id: 4, nombre: 'Llaves', icono: 'llave' },
  { id: 5, nombre: 'Accesorios', icono: 'mochila' },
  { id: 6, nombre: 'Útiles', icono: 'libro' },
];

export const LUGARES: Lugar[] = [
  { id: 1, nombre: 'Bloque A', cercanos: [2, 7] },
  { id: 2, nombre: 'Bloque B', cercanos: [1, 7] },
  { id: 3, nombre: 'Biblioteca', cercanos: [8] },
  { id: 4, nombre: 'Comedor', cercanos: [5] },
  { id: 5, nombre: 'Cancha deportiva', cercanos: [4, 6] },
  { id: 6, nombre: 'Parqueadero', cercanos: [5] },
  { id: 7, nombre: 'Laboratorios de computación', cercanos: [1, 2] },
  { id: 8, nombre: 'Auditorio', cercanos: [3] },
];

/**
 * Cuentas de demostración. Las claves se guardan con un hash simulado (ver auth.service.ts);
 * la contraseña de todas es "Demo2026*". En la API real el servidor usará bcrypt.
 */
export const CLAVE_DEMO = 'Demo2026*';
export const HASH_DEMO = '80bc75f2-9';

export const USUARIOS: Usuario[] = [
  { id: 1, nombre: 'Administración ESPE', correo: 'admin@espe.edu.ec', claveHash: HASH_DEMO, rol: 'admin', creadoEn: '2026-09-01T08:00:00' },
  { id: 2, nombre: 'Andrea Morales', correo: 'andrea.morales@espe.edu.ec', claveHash: HASH_DEMO, rol: 'usuario', telefono: '0991234567', creadoEn: '2026-09-02T09:00:00' },
  { id: 3, nombre: 'Carlos Vera', correo: 'carlos.vera@espe.edu.ec', claveHash: HASH_DEMO, rol: 'usuario', telefono: '0987654321', creadoEn: '2026-09-03T09:00:00' },
  { id: 4, nombre: 'María Cedeño', correo: 'maria.cedeno@espe.edu.ec', claveHash: HASH_DEMO, rol: 'usuario', creadoEn: '2026-09-04T09:00:00' },
];

export const PUBLICACIONES: Publicacion[] = [
  {
    id: 1, tipo: 'perdido', usuarioId: 2, categoriaId: 5, lugarId: 3,
    titulo: 'Mochila negra con llavero',
    descripcion: 'Mochila negra marca Totto con un llavero. Adentro había un cuaderno de cálculo.',
    fechaEvento: '2026-11-28', estado: 'activa', creadoEn: '2026-11-28T10:00:00',
  },
  {
    id: 2, tipo: 'encontrado', usuarioId: 3, categoriaId: 5, lugarId: 3,
    titulo: 'Mochila negra encontrada',
    descripcion: 'Mochila negra con llavero, estaba sobre una mesa del segundo piso de la biblioteca.',
    fechaEvento: '2026-11-29', lugarResguardo: 'Lo tengo conmigo',
    preguntaVerificacion: '¿Qué figura tiene el llavero?',
    respuestaVerificacion: 'un dinosaurio verde',
    estado: 'activa', creadoEn: '2026-11-29T09:30:00',
  },
  {
    id: 3, tipo: 'perdido', usuarioId: 2, categoriaId: 2, lugarId: 7,
    titulo: 'Calculadora Casio fx-991',
    descripcion: 'Calculadora científica Casio fx-991 con tapa gris, la olvidé después de la clase de métodos numéricos.',
    fechaEvento: '2026-11-26', estado: 'activa', creadoEn: '2026-11-26T15:00:00',
  },
  {
    id: 4, tipo: 'encontrado', usuarioId: 4, categoriaId: 2, lugarId: 2,
    titulo: 'Calculadora científica Casio',
    descripcion: 'Calculadora científica Casio de color gris encontrada en el aula 204 del Bloque B.',
    fechaEvento: '2026-11-27', lugarResguardo: 'Lo dejé en la secretaría de la carrera',
    preguntaVerificacion: '¿Qué tiene escrito o pegado en la tapa?',
    respuestaVerificacion: 'una calcomanía de un gato y las iniciales AM',
    estado: 'activa', creadoEn: '2026-11-27T11:00:00',
  },
  {
    id: 5, tipo: 'encontrado', usuarioId: 3, categoriaId: 4, lugarId: 6,
    titulo: 'Llaves con llavero rojo',
    descripcion: 'Juego de tres llaves con un llavero rojo, encontradas junto a la garita del parqueadero.',
    fechaEvento: '2026-11-30', lugarResguardo: 'Lo dejé en la garita del parqueadero',
    preguntaVerificacion: '¿Qué dice el llavero?',
    respuestaVerificacion: 'Universidad de las Fuerzas Armadas ESPE',
    estado: 'activa', creadoEn: '2026-11-30T08:00:00',
  },
  {
    id: 6, tipo: 'perdido', usuarioId: 4, categoriaId: 1, lugarId: 4,
    titulo: 'Carnet universitario',
    descripcion: 'Perdí mi carnet dentro de una funda plástica transparente, posiblemente en el comedor a la hora del almuerzo.',
    fechaEvento: '2026-11-25', estado: 'activa', creadoEn: '2026-11-25T14:00:00',
  },
  {
    id: 7, tipo: 'encontrado', usuarioId: 2, categoriaId: 3, lugarId: 5,
    titulo: 'Chaqueta azul marino',
    descripcion: 'Chaqueta azul marino talla M, estaba en las gradas de la cancha deportiva.',
    fechaEvento: '2026-12-01', lugarResguardo: 'Lo tengo conmigo',
    preguntaVerificacion: '¿Qué hay dentro del bolsillo derecho?',
    respuestaVerificacion: 'un par de audífonos blancos',
    estado: 'activa', creadoEn: '2026-12-01T17:00:00',
  },
  {
    id: 8, tipo: 'perdido', usuarioId: 3, categoriaId: 6, lugarId: 1,
    titulo: 'Libro de Cálculo de Stewart',
    descripcion: 'Libro de Cálculo de James Stewart con tapa dura azul, subrayado en los primeros capítulos.',
    fechaEvento: '2026-11-24', estado: 'activa', creadoEn: '2026-11-24T12:00:00',
  },
  {
    id: 9, tipo: 'encontrado', usuarioId: 4, categoriaId: 2, lugarId: 7,
    titulo: 'Audífonos inalámbricos negros',
    descripcion: 'Estuche de audífonos inalámbricos de color negro, encontrado en el laboratorio de computación 3.',
    fechaEvento: '2026-12-02', lugarResguardo: 'Lo tengo conmigo',
    preguntaVerificacion: '¿Qué marca y qué detalle tiene el estuche por fuera?',
    respuestaVerificacion: 'marca Soundcore con un rayón en la tapa',
    estado: 'activa', creadoEn: '2026-12-02T10:00:00',
  },
  {
    id: 10, tipo: 'encontrado', usuarioId: 3, categoriaId: 6, lugarId: 2,
    titulo: 'Cuaderno universitario verde',
    descripcion: 'Cuaderno de espiral de tapa verde, con apuntes de programación.',
    fechaEvento: '2026-11-20', lugarResguardo: 'Lo tengo conmigo',
    preguntaVerificacion: '¿Cuál es el nombre escrito en la primera hoja?',
    respuestaVerificacion: 'Daniela Pico',
    estado: 'resuelta', creadoEn: '2026-11-20T09:00:00',
  },
];

export const CASOS: Caso[] = [
  {
    id: 1, publicacionId: 10, reclamanteId: 4,
    respuesta: 'Daniela Pico', estado: 'cerrado', resultado: 'recibido',
    historial: [
      { estado: 'abierto', fecha: '2026-11-21T10:00:00' },
      { estado: 'confirmada', fecha: '2026-11-21T12:00:00' },
      { estado: 'entregado', fecha: '2026-11-22T09:00:00' },
      { estado: 'cerrado', fecha: '2026-11-22T09:30:00', nota: 'El dueño confirmó que recibió el objeto.' },
    ],
    creadoEn: '2026-11-21T10:00:00', actualizadoEn: '2026-11-22T09:30:00',
  },
];

export const NOTIFICACIONES: Notificacion[] = [
  {
    id: 1, usuarioId: 2, tipo: 'sistema', leida: false, creadoEn: '2026-11-28T10:01:00',
    mensaje: 'Bienvenida a FindIt. Publica lo que perdiste o encontraste y te avisaremos cuando haya coincidencias.',
    enlace: '/publicar',
  },
];
