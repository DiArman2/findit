import { TestBed } from '@angular/core/testing';
import { ContactosService } from './contactos.service';
import { CasosService } from './casos.service';
import { PublicacionesService } from './publicaciones.service';
import { AuthService } from './auth.service';
import { NotificacionesService } from './notificaciones.service';
import { StorageService } from './storage.service';

describe('Contacto previo y entrega en ambas direcciones', () => {
  let contactos: ContactosService;
  let casos: CasosService;
  let pubs: PublicacionesService;
  let auth: AuthService;
  const entrar = (nombre: string) => auth.login(nombre + '@espe.edu.ec', 'Demo2026*');
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({});
    contactos = TestBed.inject(ContactosService);
    casos = TestBed.inject(CasosService);
    pubs = TestBed.inject(PublicacionesService);
    auth = TestBed.inject(AuthService);
  });

  it('el dueño contacta un hallazgo, ambas partes aceptan y solo después se verifica', () => {
    entrar('andrea.morales');
    const contacto = contactos.iniciar(2, 'El llavero tiene un dinosaurio verde');
    expect(casos.dePublicacion(2)).toHaveLength(0);
    expect(() => casos.desdeContacto(contacto.id)).toThrow(/aceptar/);
    expect(() => contactos.aceptar(contacto.id)).toThrow(/autor/);
    entrar('carlos.vera');
    contactos.aceptar(contacto.id);
    const caso = casos.recibidos()[0];
    expect(caso.reclamanteId).toBe(2);
    expect(caso.encontradoPorId).toBe(3);
    expect(casos.contactoContraparte(caso.id)).toBeNull();
    casos.aceptar(caso.id);
    expect(casos.contactoContraparte(caso.id)?.correo).toContain('andrea');
    casos.marcarEntregado(caso.id);
    entrar('andrea.morales');
    casos.confirmarRecepcion(caso.id);
    expect(pubs.obtener(1)?.estado).toBe('resuelta');
    expect(pubs.obtener(2)?.estado).toBe('resuelta');
    expect(contactos.mios()[0].estado).toBe('cerrado');
  });

  it('quien encuentra contacta una pérdida sin publicar y entrega al autor dueño', () => {
    entrar('carlos.vera');
    const c = contactos.iniciar(1, 'Creo que encontré tu mochila');
    entrar('andrea.morales');
    contactos.aceptar(c.id);
    const caso = casos.mios()[0];
    expect(caso.reclamanteId).toBe(2);
    expect(caso.encontradoPorId).toBe(3);
    expect(casos.recibidos()).toHaveLength(0);
    expect(() => casos.aceptar(caso.id)).toThrow(/Solo quien/);
    entrar('carlos.vera');
    expect(() => casos.aceptar(caso.id)).toThrow(/detalles/);
    entrar('andrea.morales');
    casos.responderVerificacion(caso.id, 'Tiene un llavero de dinosaurio verde');
    entrar('carlos.vera');
    casos.aceptar(caso.id);
    expect(casos.contactoContraparte(caso.id)?.correo).toContain('andrea');
    expect(() => casos.confirmarRecepcion(caso.id)).toThrow();
    casos.marcarEntregado(caso.id);
    entrar('andrea.morales');
    casos.confirmarRecepcion(caso.id);
    expect(pubs.obtener(1)?.estado).toBe('resuelta');
    expect(casos.obtener(caso.id)?.resultado).toBe('recibido');
  });

  it('privacidad, duplicados y permisos de terceros y administrador', () => {
    entrar('andrea.morales');
    const c = contactos.iniciar(2, 'Detalles privados del objeto');
    expect(() => contactos.iniciar(2, 'Otra solicitud')).toThrow(/curso/);
    entrar('maria.cedeno');
    expect(contactos.mios()).toHaveLength(0);
    expect(() => contactos.enviar(c.id, 'Intrusión')).toThrow(/participantes/);
    expect(() => contactos.aceptar(c.id)).toThrow(/participantes/);
    entrar('admin');
    expect(contactos.mios()).toHaveLength(0);
    expect(contactos.reportados()).toHaveLength(0);
    expect(() => contactos.iniciar(2, 'Contacto admin')).toThrow();
    expect(() => contactos.enviar(c.id, 'Mensaje admin')).toThrow();
    expect(() => pubs.actualizar(2, {} as never)).toThrow(/autor/);
    expect(() => pubs.resolver(2)).toThrow(/administración/);
  });

  it('permite responder, rechazar y cerrar solicitudes con avisos', () => {
    entrar('andrea.morales');
    const c = contactos.iniciar(2, 'Mi mochila perdida');
    entrar('carlos.vera');
    contactos.enviar(c.id, 'Describe los detalles');
    contactos.rechazar(c.id);
    expect(casos.dePublicacion(2)).toHaveLength(0);
    expect(() => contactos.enviar(c.id, 'Otro mensaje')).toThrow();
    entrar('andrea.morales');
    expect(contactos.mios()[0].mensajes).toHaveLength(2);
    expect(
      TestBed.inject(NotificacionesService)
        .mias()
        .some((n) => n.mensaje.includes('rechazada')),
    ).toBe(true);
    const otro = contactos.iniciar(2, 'Nueva consulta');
    contactos.cerrar(otro.id);
    expect(contactos.mios().find((x) => x.id === otro.id)?.estado).toBe('cerrado');
  });

  it('los mensajes solo llegan a moderación cuando una parte los reporta', () => {
    entrar('andrea.morales');
    const c = contactos.iniciar(2, 'Mensaje que será reportado');
    contactos.reportar(c.id, 'El mensaje incluye contenido inapropiado');
    entrar('admin');
    expect(contactos.reportados()).toHaveLength(1);
    contactos.resolverReporte(c.id, 'Se cierra por contenido inapropiado');
    expect(contactos.reportados()[0].estado).toBe('cerrado');
    entrar('andrea.morales');
    expect(contactos.mios()[0].reporte?.resolucion).toContain('inapropiado');
  });

  it('al retirar una publicación se cierran contactos y casos', () => {
    entrar('andrea.morales');
    const c = contactos.iniciar(2, 'Mi objeto tiene un dinosaurio');
    entrar('carlos.vera');
    contactos.aceptar(c.id);
    const caso = casos.recibidos()[0];
    entrar('admin');
    pubs.eliminar(2, 'Contenido no permitido');
    expect(casos.obtener(caso.id)?.resultado).toBe('moderacion');
    entrar('andrea.morales');
    expect(contactos.mios()[0].estado).toBe('cerrado');
    expect(() => contactos.enviar(c.id, 'Otro mensaje')).toThrow();
  });

  it('persiste mensajes y estados al recargar servicios', () => {
    entrar('andrea.morales');
    contactos.iniciar(2, 'Mensaje persistente');
    expect(
      TestBed.inject(StorageService).leer<any[]>('contactos', [])[0].mensajes[0].contenido,
    ).toBe('Mensaje persistente');
  });
});
