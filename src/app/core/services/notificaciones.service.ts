import { computed, inject, Injectable, signal } from '@angular/core';
import { NOTIFICACIONES } from '../data/mock-data';
import { Notificacion, TipoNotificacion } from '../models/models';
import { AuthService } from './auth.service';
import { ahoraISO, siguienteId, StorageService } from './storage.service';

/** Notificaciones internas (RF11). GET /api/notificaciones y PATCH /api/notificaciones/{id}/leida. */
@Injectable({ providedIn: 'root' })
export class NotificacionesService {
  private readonly storage = inject(StorageService);
  private readonly auth = inject(AuthService);

  private readonly todas = signal<Notificacion[]>(this.storage.leer('notificaciones', NOTIFICACIONES));

  readonly mias = computed(() => {
    const u = this.auth.usuarioActual();
    if (!u) return [];
    return this.todas()
      .filter((n) => n.usuarioId === u.id)
      .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.id - a.id);
  });

  readonly noLeidas = computed(() => this.mias().filter((n) => !n.leida).length);

  notificar(usuarioId: number, tipo: TipoNotificacion, mensaje: string, enlace?: string): void {
    const nueva: Notificacion = {
      id: siguienteId(this.todas()),
      usuarioId,
      tipo,
      mensaje,
      enlace,
      leida: false,
      creadoEn: ahoraISO(),
    };
    this.persistir([...this.todas(), nueva]);
  }

  marcarLeida(id: number): void {
    const u = this.auth.usuarioActual();
    this.persistir(this.todas().map((n) => (n.id === id && n.usuarioId === u?.id ? { ...n, leida: true } : n)));
  }

  marcarTodasLeidas(): void {
    const u = this.auth.usuarioActual();
    if (!u) return;
    this.persistir(this.todas().map((n) => (n.usuarioId === u.id ? { ...n, leida: true } : n)));
  }

  private persistir(lista: Notificacion[]): void {
    this.todas.set(lista);
    this.storage.guardar('notificaciones', lista);
  }
}
