import { Component, computed, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { ConCambios } from '../../core/guards/cambios.guard';
import { NuevaPublicacion, Publicacion, TipoPublicacion } from '../../core/models/models';
import { CasosService } from '../../core/services/casos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { StorageService } from '../../core/services/storage.service';
import { ToastService } from '../../core/services/toast.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { PublicacionForm } from '../../shared/components/publicacion-form/publicacion-form';

/** Crear (/publicar) y editar (/publicar/:id/editar) con el mismo asistente. */
@Component({
  selector: 'app-publicar',
  imports: [PublicacionForm, EmptyState, ConfirmDialog],
  host: { '(window:beforeunload)': 'alCerrarPestana($event)' },
  template: `
    <div class="marco">
      <header class="portada titular encabezado">
        <p class="etiqueta">{{ id() ? 'Editar' : 'Publicar' }}</p>
        @if (id()) {
          <h1>Ajusta <span class="gris">tu publicación</span></h1>
        } @else {
          <h1>Cuéntanos <span class="gris">qué pasó</span></h1>
        }
      </header>
    </div>

    <div class="contenedor vista">
      @if (bloqueo(); as b) {
        <app-empty-state
          icono="candado"
          [titulo]="b"
          textoAccion="Ir a Mi espacio"
          (accion)="ir('/mi-espacio')"
        />
      } @else {
        <div class="panel">
          <app-publicacion-form
            [inicial]="original()"
            [tipoInicial]="tipoValido()"
            [error]="error()"
            (guardar)="guardar($event)"
            (cancelar)="ir(id() ? '/mi-espacio' : '/')"
          />
        </div>
      }
    </div>
    <app-confirm-dialog />
  `,
  styles: `
    .encabezado {
      padding: clamp(2.5rem, 6vw, 4.5rem) 1.25rem clamp(4.5rem, 9vw, 6.5rem);
    }
    /* El asistente sube sobre el final del degradado, como una superficie elevada */
    .vista {
      position: relative;
      max-width: 52rem;
      margin-top: clamp(-4rem, -7vw, -2.5rem);
      padding-bottom: clamp(2rem, 5vw, 3.5rem);
    }
    h1 {
      font-size: clamp(2.125rem, 5vw, 3.25rem);
    }
  `,
})
export class Publicar implements ConCambios {
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly storage = inject(StorageService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);

  readonly id = input<string>();
  /** ?tipo=perdido|encontrado */
  readonly tipo = input<string>();

  private readonly formulario = viewChild(PublicacionForm);
  private readonly dialogo = viewChild.required(ConfirmDialog);
  private guardado = false;

  protected readonly error = signal('');
  protected readonly tipoValido = computed<TipoPublicacion | undefined>(() => {
    const t = this.tipo();
    return t === 'perdido' || t === 'encontrado' ? t : undefined;
  });

  /** Publicación a editar; la respuesta privada se pide al servicio, que valida el permiso. */
  protected readonly original = computed<Publicacion | undefined>(() => {
    const id = this.id();
    const p = id ? this.pubs.obtener(Number(id)) : undefined;
    return p && { ...p, respuestaVerificacion: this.pubs.respuestaPrivada(p.id) };
  });

  /** Anticipa los motivos por los que el servicio rechazaría la edición. */
  protected readonly bloqueo = computed(() => {
    if (!this.id()) return '';
    const p = this.original();
    if (!p) return 'La publicación no existe o fue retirada.';
    if (!this.pubs.esAutor(p)) return 'Solo el autor puede editar la publicación.';
    if (p.estado === 'resuelta' || p.estado === 'retirada')
      return 'Una publicación resuelta ya no se puede editar.';
    if (this.casos.tieneActivos(p.id)) return 'No se puede editar mientras hay reclamos en curso.';
    return '';
  });

  protected guardar(datos: NuevaPublicacion): void {
    this.error.set('');
    try {
      const id = this.id();
      let destino: number;
      if (id) {
        destino = Number(id);
        this.pubs.actualizar(destino, datos);
      } else {
        destino = this.pubs.crear(datos).id;
      }
      if (this.storage.falloGuardado()) {
        this.toasts.mostrar(
          'El navegador no pudo guardar la publicación: quita la imagen o usa una más pequeña.',
          'error',
          7000,
        );
      } else {
        this.toasts.mostrar(
          'Publicación enviada a revisión. Será visible cuando la administración la apruebe.',
        );
      }
      this.guardado = true;
      this.ir(`/objeto/${destino}`);
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo guardar.');
    }
  }

  /** Lo consulta cambiosGuard al navegar (también con Cancelar). */
  async puedeSalir(): Promise<boolean> {
    if (!this.hayPendientes()) return true;
    const r = await this.dialogo().abrir({
      titulo: '¿Salir sin guardar?',
      texto: 'Los datos que escribiste se perderán.',
      confirmar: 'Salir sin guardar',
      cancelar: 'Seguir editando',
      peligro: true,
    });
    return r !== null;
  }

  protected alCerrarPestana(evento: BeforeUnloadEvent): void {
    if (this.hayPendientes()) evento.preventDefault();
  }

  private hayPendientes(): boolean {
    return !this.guardado && !!this.formulario()?.hayCambios();
  }

  protected ir(ruta: string): void {
    void this.router.navigateByUrl(ruta);
  }
}
