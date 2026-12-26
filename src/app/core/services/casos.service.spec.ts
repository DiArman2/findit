import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';
import { CasosService } from './casos.service';
import { NotificacionesService } from './notificaciones.service';
import { PublicacionesService } from './publicaciones.service';

const CLAVE = 'Demo2026*';
const ANDREA = 'andrea.morales@espe.edu.ec'; // id 2: perdió la mochila y la calculadora
const CARLOS = 'carlos.vera@espe.edu.ec'; // id 3: encontró la mochila (publicación 2)
const MARIA = 'maria.cedeno@espe.edu.ec'; // id 4

describe('CasosService (reclamo entre usuarios, RF08 y RF09)', () => {
  let casos: CasosService;
  let auth: AuthService;
  let pubs: PublicacionesService;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    casos = TestBed.inject(CasosService);
    auth = TestBed.inject(AuthService);
    pubs = TestBed.inject(PublicacionesService);
  });

  const entrar = (correo: string) => auth.login(correo, CLAVE);

  it('crea un reclamo "abierto" y avisa a quien encontró el objeto', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    expect(c.estado).toBe('abierto');

    entrar(CARLOS);
    const avisos = TestBed.inject(NotificacionesService).mias();
    expect(avisos.some((n) => n.tipo === 'caso' && n.mensaje.includes('Mochila negra encontrada'))).toBe(true);
  });

  it('anti-fraude: no se reclama lo propio, ni dos veces, ni como administrador', () => {
    entrar(CARLOS);
    expect(() => casos.reclamar(2, 'cualquier cosa')).toThrow(/tú publicaste/);

    entrar(ANDREA);
    casos.reclamar(2, 'un dinosaurio verde');
    expect(() => casos.reclamar(2, 'otra vez')).toThrow(/Ya reclamaste/);

    entrar('admin@espe.edu.ec');
    expect(() => casos.reclamar(2, 'soy admin')).toThrow(/administradores/);
  });

  it('un reclamo rechazado no se puede repetir sobre el mismo objeto', () => {
    entrar(MARIA);
    const c = casos.reclamar(2, 'una mariposa');
    entrar(CARLOS);
    casos.rechazar(c.id);
    entrar(MARIA);
    expect(casos.obtener(c.id)?.resultado).toBe('rechazado');
    expect(() => casos.reclamar(2, 'un dinosaurio verde')).toThrow(/Ya reclamaste/);
  });

  it('solo quien encontró el objeto acepta, rechaza o marca la entrega', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    expect(() => casos.aceptar(c.id)).toThrow(/Solo quien encontró/);
    expect(() => casos.rechazar(c.id)).toThrow(/Solo quien encontró/);
    entrar(MARIA);
    expect(() => casos.aceptar(c.id)).toThrow(/Solo quien encontró/);
  });

  it('el contacto solo se revela a las dos partes y solo tras aceptar', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    expect(casos.contactoContraparte(c.id)).toBeNull(); // aún abierto

    entrar(CARLOS);
    casos.aceptar(c.id);
    expect(casos.contactoContraparte(c.id)?.nombre).toBe('Andrea Morales');

    entrar(ANDREA);
    expect(casos.contactoContraparte(c.id)?.correo).toBe(CARLOS);

    entrar(MARIA); // un tercero nunca ve el contacto
    expect(casos.contactoContraparte(c.id)).toBeNull();
  });

  it('la respuesta correcta es privada: solo la ve quien encontró el objeto', () => {
    entrar(ANDREA);
    expect(pubs.respuestaPrivada(2)).toBeUndefined();
    entrar(CARLOS);
    expect(pubs.respuestaPrivada(2)).toBe('un dinosaurio verde');
  });

  it('la administración ve la respuesta correcta solo mientras hay un reporte sin resolver', () => {
    const ADMIN = 'admin@espe.edu.ec';
    entrar(ADMIN);
    expect(pubs.respuestaPrivada(2)).toBeUndefined();
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio');
    entrar(CARLOS);
    casos.aceptar(c.id);
    entrar(ADMIN);
    expect(pubs.respuestaPrivada(2)).toBeUndefined();

    entrar(CARLOS);
    casos.reportar(c.id, 'No llega a la cita acordada');
    entrar(ADMIN);
    expect(pubs.respuestaPrivada(2)).toBe('un dinosaurio verde');
    expect(pubs.respuestaPrivada(5)).toBeUndefined(); // otro hallazgo, sin reporte
    casos.resolverReporte(c.id, 'Se cierra el caso');
    expect(pubs.respuestaPrivada(2)).toBeUndefined();
  });

  it('la pista compara la respuesta del reclamante con la correcta (solo para quien encontró)', () => {
    entrar(ANDREA);
    const buena = casos.reclamar(2, 'Un dinosaurio verde');
    entrar(MARIA);
    const mala = casos.reclamar(2, 'una mariposa azul');
    entrar(ANDREA);
    expect(casos.pistaRespuesta(buena.id)).toBeNull(); // el reclamante no la ve
    entrar(CARLOS);
    expect(casos.pistaRespuesta(buena.id)).toBe(1);
    expect(casos.pistaRespuesta(mala.id)).toBe(0);
  });

  it('ciclo completo: abierto → confirmada → entregado → cerrado y resuelve las publicaciones', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    entrar(CARLOS);
    casos.aceptar(c.id);
    expect(() => casos.confirmarRecepcion(c.id)).toThrow(); // quien encontró no confirma la recepción
    casos.marcarEntregado(c.id);

    entrar(ANDREA);
    casos.confirmarRecepcion(c.id);
    const final = casos.obtener(c.id)!;
    expect(final.estado).toBe('cerrado');
    expect(final.resultado).toBe('recibido');
    expect(pubs.obtener(2)?.estado).toBe('resuelta'); // el hallazgo
    expect(pubs.obtener(1)?.estado).toBe('resuelta'); // el reporte de pérdida vinculado
  });

  it('respeta el diagrama de estados: no se salta pasos', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    entrar(CARLOS);
    expect(() => casos.marcarEntregado(c.id)).toThrow(/No se puede pasar/);
  });

  it('al entregarse a uno, los otros reclamos se cierran con su motivo', () => {
    entrar(MARIA);
    const otro = casos.reclamar(2, 'no sé');
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    entrar(CARLOS);
    casos.aceptar(c.id);
    casos.marcarEntregado(c.id);
    entrar(ANDREA);
    casos.confirmarRecepcion(c.id);
    expect(casos.obtener(otro.id)?.resultado).toBe('otro_entregado');
  });

  it('no se puede aceptar a una segunda persona mientras hay una confirmada', () => {
    entrar(MARIA);
    const a = casos.reclamar(2, 'un dinosaurio');
    entrar(ANDREA);
    const b = casos.reclamar(2, 'un dinosaurio verde');
    entrar(CARLOS);
    casos.aceptar(a.id);
    expect(() => casos.aceptar(b.id)).toThrow(/otra persona/);
  });

  it('un reclamo sin respuesta se cierra a los 7 días y se puede volver a reclamar', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    expect(casos.expirarVencidos(new Date(Date.now() + 3 * 86_400_000))).toBe(0);
    expect(casos.expirarVencidos(new Date(Date.now() + 8 * 86_400_000))).toBe(1);
    expect(casos.obtener(c.id)?.resultado).toBe('expirado');
    expect(() => casos.reclamar(2, 'un dinosaurio verde')).not.toThrow();
  });

  it('un reporte lo resuelve la administración y cierra el caso', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio verde');
    expect(() => casos.reportar(c.id, 'No se presentó a la entrega')).toThrow(/contacto habilitado/);
    entrar(CARLOS);
    casos.aceptar(c.id);
    entrar(MARIA);
    expect(() => casos.reportar(c.id, 'Yo no participo pero reporto')).toThrow(/participan/);
    entrar(CARLOS);
    casos.reportar(c.id, 'La persona no se presentó a la entrega');
    expect(casos.reportados().length).toBe(1);

    expect(() => casos.resolverReporte(c.id, 'Se cierra el caso')).toThrow(/administración/);
    entrar('admin@espe.edu.ec');
    casos.resolverReporte(c.id, 'Se cierra el caso y se reabre el objeto');
    expect(casos.obtener(c.id)?.resultado).toBe('moderacion');
    expect(casos.reportados().length).toBe(0);
  });

  it('retirar la publicación deja resuelto su reporte pendiente con el motivo', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio');
    entrar(CARLOS);
    casos.aceptar(c.id);
    casos.reportar(c.id, 'No llega a la cita acordada');
    entrar('admin@espe.edu.ec');
    expect(casos.reportados().length).toBe(1);
    pubs.eliminar(2, 'Contenido no apto');

    expect(casos.reportados()).toEqual([]);
    expect(casos.obtener(c.id)).toMatchObject({
      estado: 'cerrado',
      resultado: 'moderacion',
      reporte: { motivo: 'No llega a la cita acordada', resolucion: 'Publicación retirada por moderación: Contenido no apto' },
    });
  });

  it('retirar también resuelve el reporte de un caso ya cerrado, sin cambiar su resultado', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio');
    entrar(CARLOS);
    casos.aceptar(c.id);
    casos.marcarEntregado(c.id);
    entrar(ANDREA);
    casos.reportar(c.id, 'Llegó con un golpe');
    casos.confirmarRecepcion(c.id);
    entrar('admin@espe.edu.ec');
    pubs.eliminar(2, 'Contenido no apto');
    expect(casos.reportados()).toEqual([]);
    expect(casos.obtener(c.id)!.resultado).toBe('recibido');
  });

  it('resolver el reporte de un caso ya cerrado solo guarda la decisión y avisa a ambas partes', () => {
    entrar(ANDREA);
    const c = casos.reclamar(2, 'un dinosaurio');
    entrar(CARLOS);
    casos.aceptar(c.id);
    casos.marcarEntregado(c.id);
    entrar(ANDREA);
    casos.reportar(c.id, 'Llegó con un golpe');
    casos.confirmarRecepcion(c.id);
    const antes = casos.obtener(c.id)!;

    entrar('admin@espe.edu.ec');
    casos.resolverReporte(c.id, 'Se habló con ambas partes');
    expect(casos.reportados()).toEqual([]);
    expect(casos.obtener(c.id)).toEqual({ ...antes, reporte: { ...antes.reporte!, resolucion: 'Se habló con ambas partes' } });
    for (const correo of [ANDREA, CARLOS]) {
      entrar(correo);
      const avisos = TestBed.inject(NotificacionesService).mias();
      expect(avisos.some((n) => n.mensaje.includes('Se habló con ambas partes') && !n.mensaje.includes('cerró el caso'))).toBe(true);
    }
  });

  describe('enlaces de los avisos', () => {
    const reclamo = (id: number) => `/mi-espacio?tab=reclamos#caso-${id}`;
    const recibido = (id: number) => `/mi-espacio?tab=recibidos#caso-${id}`;

    /** Enlaces de los avisos de casos de una persona, del más reciente al más antiguo. */
    const enlaces = (correo: string) => {
      entrar(correo);
      return TestBed.inject(NotificacionesService)
        .mias()
        .filter((n) => n.tipo === 'caso')
        .sort((a, b) => b.id - a.id)
        .map((n) => n.enlace);
    };

    it('nuevo reclamo, aceptación, entrega y cierre llevan al caso exacto de cada parte', () => {
      entrar(MARIA);
      const otro = casos.reclamar(2, 'un gato');
      entrar(ANDREA);
      const c = casos.reclamar(2, 'un dinosaurio');
      expect(enlaces(ANDREA)).toEqual([reclamo(c.id)]);
      expect(enlaces(CARLOS)).toEqual([recibido(c.id), recibido(otro.id)]);
      casos.aceptar(c.id);
      casos.marcarEntregado(c.id);
      expect(enlaces(ANDREA)).toEqual(Array(3).fill(reclamo(c.id)));
      casos.confirmarRecepcion(c.id);
      expect(enlaces(CARLOS)).toEqual([recibido(c.id), recibido(c.id), recibido(otro.id)]);
      // El reclamo de María se cierra porque el objeto se entregó a otra persona
      expect(enlaces(MARIA)).toEqual(Array(2).fill(reclamo(otro.id)));
    });

    it('rechazo, expiración y retiro por moderación llevan a Mis reclamos', () => {
      entrar(ANDREA);
      const c = casos.reclamar(2, 'un gato');
      const otro = casos.reclamar(5, 'ESPE');
      entrar(CARLOS);
      casos.rechazar(c.id);
      expect(enlaces(ANDREA)[0]).toBe(reclamo(c.id));
      casos.expirarVencidos(new Date(Date.now() + 8 * 86_400_000));
      expect(enlaces(ANDREA)).toEqual([reclamo(otro.id), reclamo(c.id), reclamo(otro.id), reclamo(c.id)]);
      const nuevo = casos.reclamar(5, 'ESPE');
      entrar('admin@espe.edu.ec');
      pubs.eliminar(5, 'Contenido no apto');
      expect(enlaces(ANDREA)[0]).toBe(reclamo(nuevo.id));
      expect(enlaces(ANDREA).length).toBe(6);
    });

    it('un reporte y su resolución enlazan al caso exacto para cada rol', () => {
      entrar(ANDREA);
      const c = casos.reclamar(2, 'un dinosaurio');
      entrar(CARLOS);
      casos.aceptar(c.id);
      casos.reportar(c.id, 'No llega a la cita acordada');
      expect(enlaces(ANDREA)[0]).toBe(reclamo(c.id));
      entrar('admin@espe.edu.ec');
      expect(TestBed.inject(NotificacionesService).mias()[0].enlace).toBe(
        `/admin?tab=reportes&caso=${c.id}#caso-${c.id}`,
      );
      casos.resolverReporte(c.id, 'Se cierra el caso');
      expect(enlaces(ANDREA)[0]).toBe(reclamo(c.id));
      expect(enlaces(CARLOS)[0]).toBe(recibido(c.id));
    });
  });
});
