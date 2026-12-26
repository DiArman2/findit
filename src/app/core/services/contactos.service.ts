import { computed, inject, Injectable, Injector, signal } from '@angular/core';
import { Caso, ContactoPublicacion } from '../models/models';
import { AuthService } from './auth.service';
import { CasosService } from './casos.service';
import { PublicacionesService } from './publicaciones.service';
import { NotificacionesService } from './notificaciones.service';
import { StorageService, ahoraISO, siguienteId } from './storage.service';

@Injectable({ providedIn: 'root' })
export class ContactosService {
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);
  private readonly pubs = inject(PublicacionesService);
  private readonly avisos = inject(NotificacionesService);
  private readonly injector = inject(Injector);
  private readonly lista = signal(this.storage.leer<ContactoPublicacion[]>('contactos', []));
  readonly mios = computed(() => {
    const u = this.auth.usuarioActual();
    return u && u.rol === 'usuario'
      ? this.lista()
          .filter((c) => c.emisorId === u.id || c.receptorId === u.id)
          .sort((a, b) => b.actualizadoEn.localeCompare(a.actualizadoEn) || b.id - a.id)
      : [];
  });
  readonly reportados = computed(() =>
    this.auth.esAdmin() ? this.lista().filter((c) => c.reporte) : [],
  );

  iniciar(publicacionId: number, contenido: string): ContactoPublicacion {
    const u = this.auth.usuarioActual();
    const p = this.pubs.obtener(publicacionId);
    if (!u || u.rol !== 'usuario') throw new Error('Inicia sesión como usuario para contactar.');
    if (!p || p.estado !== 'activa')
      throw new Error('Solo puedes contactar publicaciones activas.');
    if (p.usuarioId === u.id) throw new Error('No puedes contactarte a ti mismo.');
    if (
      this.lista().some(
        (c) =>
          c.publicacionId === p.id &&
          (c.emisorId === u.id || c.receptorId === u.id) &&
          (c.estado === 'pendiente' || c.estado === 'aceptado'),
      )
    )
      throw new Error('Ya tienes un contacto en curso. Consúltalo en Mensajes.');
    const texto = this.validarTexto(contenido);
    const ahora = ahoraISO();
    const c: ContactoPublicacion = {
      id: siguienteId(this.lista()),
      publicacionId,
      emisorId: u.id,
      receptorId: p.usuarioId,
      estado: 'pendiente',
      mensajes: [{ emisorId: u.id, contenido: texto, creadoEn: ahora }],
      creadoEn: ahora,
      actualizadoEn: ahora,
    };
    this.guardar([...this.lista(), c]);
    this.notificar(p.usuarioId, c.id, 'Recibiste un contacto por "' + p.titulo + '".');
    return c;
  }

  enviar(id: number, contenido: string): void {
    const c = this.exigirParte(id);
    this.exigirVigente(c);
    const mensaje = {
      emisorId: this.auth.usuarioActual()!.id,
      contenido: this.validarTexto(contenido),
      creadoEn: ahoraISO(),
    };
    this.actualizar({ ...c, mensajes: [...c.mensajes, mensaje] });
    this.notificar(
      mensaje.emisorId === c.emisorId ? c.receptorId : c.emisorId,
      c.id,
      'Tienes un nuevo mensaje privado.',
    );
  }

  aceptar(id: number): void {
    const c = this.exigirParte(id);
    this.exigirVigente(c);
    if (c.receptorId !== this.auth.usuarioActual()!.id || c.estado !== 'pendiente')
      throw new Error('Solo el autor puede aceptar un contacto pendiente.');
    // Enviar la solicitud expresa el consentimiento del emisor; aceptar expresa el del receptor.
    const aceptado = { ...c, estado: 'aceptado' as const };
    this.actualizar(aceptado);
    try {
      const caso = this.injector.get(CasosService).desdeContacto(c.id);
      this.actualizar({ ...aceptado, casoId: caso.id });
    } catch (e) {
      this.actualizar(c);
      throw e;
    }
    this.notificar(
      c.emisorId,
      c.id,
      'Tu contacto fue aceptado. Continúa con la verificación en Mi espacio.',
    );
  }

  rechazar(id: number): void {
    const c = this.exigirParte(id);
    if (c.receptorId !== this.auth.usuarioActual()!.id || c.estado !== 'pendiente')
      throw new Error('Solo el autor puede rechazar un contacto pendiente.');
    this.actualizar({ ...c, estado: 'rechazado' });
    this.notificar(c.emisorId, c.id, 'Tu solicitud de contacto fue rechazada.');
  }

  cerrar(id: number): void {
    const c = this.exigirParte(id);
    if (c.estado !== 'pendiente')
      throw new Error(
        'Solo puedes cancelar contactos pendientes. Los casos aceptados se gestionan en Reclamos.',
      );
    this.actualizar({ ...c, estado: 'cerrado' });
    this.notificar(
      this.auth.usuarioActual()!.id === c.emisorId ? c.receptorId : c.emisorId,
      c.id,
      'El contacto fue cerrado.',
    );
  }

  cerrarDeCaso(id: number): void {
    const c = this.lista().find((x) => x.id === id);
    if (
      !c?.casoId ||
      this.storage.leer<Caso[]>('casos', []).find((caso) => caso.id === c.casoId)?.estado !==
        'cerrado'
    )
      throw new Error('El caso sigue abierto.');
    this.actualizar({ ...c, estado: 'cerrado' });
  }

  paraConversion(id: number): ContactoPublicacion {
    const c = this.exigirParte(id);
    this.exigirVigente(c);
    if (c.estado !== 'aceptado') throw new Error('Ambas partes deben aceptar el contacto.');
    return c;
  }

  reportar(id: number, motivo: string): void {
    const c = this.exigirParte(id);
    if (motivo.trim().length < 10) throw new Error('Describe el problema (mínimo 10 caracteres).');
    if (c.reporte && !c.reporte.resolucion) throw new Error('Ya hay un reporte pendiente.');
    this.actualizar({
      ...c,
      reporte: { porId: this.auth.usuarioActual()!.id, motivo: motivo.trim(), fecha: ahoraISO() },
    });
    for (const admin of this.auth.idsAdministradores())
      this.avisos.notificar(
        admin,
        'sistema',
        'Se reportó un mensaje privado.',
        `/admin?tab=mensajes&contacto=${c.id}`,
      );
  }

  resolverReporte(id: number, decision: string): void {
    if (!this.auth.esAdmin()) throw new Error('Solo la administración resuelve reportes.');
    const c = this.lista().find((x) => x.id === id);
    if (!c?.reporte || c.reporte.resolucion) throw new Error('No hay reporte pendiente.');
    if (decision.trim().length < 5) throw new Error('Indica una decisión (mínimo 5 caracteres).');
    if (c.casoId) {
      const casos = this.injector.get(CasosService);
      casos.cerrarPorContactoReportado(c.casoId, decision.trim());
    }
    this.actualizar({
      ...c,
      estado: 'cerrado',
      reporte: { ...c.reporte, resolucion: decision.trim() },
    });
    for (const idUsuario of [c.emisorId, c.receptorId])
      this.notificar(
        idUsuario,
        c.id,
        'La administración cerró el contacto reportado. Decisión: ' + decision.trim(),
      );
  }

  /** Conserva los mensajes y reportes para las partes y cierra contactos al retirar o resolver. */
  cerrarDePublicacion(publicacionId: number): void {
    const p = this.pubs.obtener(publicacionId);
    if (
      !p ||
      (!this.auth.esAdmin() &&
        p.usuarioId !== this.auth.usuarioActual()?.id &&
        !this.injector
          .get(CasosService)
          .todos()
          .some(
            (c) =>
              c.reclamanteId === this.auth.usuarioActual()?.id &&
              c.resultado === 'recibido' &&
              (c.publicacionId === publicacionId || p.usuarioId === c.reclamanteId),
          ))
    )
      throw new Error('No tienes permiso para cerrar estos contactos.');
    this.guardar(
      this.lista().map((c) =>
        c.publicacionId === publicacionId && (c.estado === 'pendiente' || c.estado === 'aceptado')
          ? { ...c, estado: 'cerrado', actualizadoEn: ahoraISO() }
          : c,
      ),
    );
  }

  private exigirParte(id: number): ContactoPublicacion {
    const u = this.auth.usuarioActual();
    const c = this.lista().find((x) => x.id === id);
    if (!u || u.rol !== 'usuario' || !c || (c.emisorId !== u.id && c.receptorId !== u.id))
      throw new Error('Solo los participantes pueden acceder al contacto.');
    return c;
  }
  private exigirVigente(c: ContactoPublicacion): void {
    if (
      (c.estado !== 'pendiente' && c.estado !== 'aceptado') ||
      this.pubs.obtener(c.publicacionId)?.estado !== 'activa'
    )
      throw new Error('El contacto ya no está disponible.');
    if (c.casoId && this.injector.get(CasosService).obtener(c.casoId)?.estado === 'cerrado')
      throw new Error('El caso ya está cerrado.');
  }
  private validarTexto(texto: string): string {
    if (texto.trim().length < 2 || texto.trim().length > 2000)
      throw new Error('Escribe un mensaje de 2 a 2000 caracteres.');
    return texto.trim();
  }
  private notificar(id: number, contactoId: number, mensaje: string): void {
    this.avisos.notificar(id, 'sistema', mensaje, `/mi-espacio?tab=mensajes&contacto=${contactoId}`);
  }
  private actualizar(c: ContactoPublicacion): void {
    this.guardar(
      this.lista().map((x) => (x.id === c.id ? { ...c, actualizadoEn: ahoraISO() } : x)),
    );
  }
  private guardar(lista: ContactoPublicacion[]): void {
    this.lista.set(lista);
    this.storage.guardar('contactos', lista);
  }
}
