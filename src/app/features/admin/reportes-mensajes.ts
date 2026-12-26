import { DatePipe } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { ContactosService } from '../../core/services/contactos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';

@Component({
  selector: 'app-reportes-mensajes',
  imports: [DatePipe, RouterLink, ConfirmDialog, EmptyState, Icon],
  template: `
    @if (activo(); as fila) {
      <div class="bandeja" [class.bandeja--abierta]="seleccionado() === fila.contacto.id">
        <section class="panel lista" aria-labelledby="titulo-reportes-mensajes">
          <h3 id="titulo-reportes-mensajes" #tituloLista tabindex="-1">Reportes de mensajes</h3>
          <ul class="lista__filas" role="list">
            @for (f of filas(); track f.contacto.id) {
              <li>
                <button
                  class="fila"
                  type="button"
                  [attr.data-contacto]="f.contacto.id"
                  [attr.aria-current]="f.contacto.id === fila.contacto.id ? 'true' : null"
                  (click)="abrir(f.contacto.id)"
                >
                  <span class="fila__cabecera">
                    <strong>Contacto #{{ f.contacto.id }}</strong>
                    <time [attr.datetime]="f.reporte.fecha">{{
                      f.reporte.fecha | date: 'd MMM'
                    }}</time>
                  </span>
                  @if (f.publicacion; as publicacion) {
                    <span class="fila__objeto">{{ publicacion.titulo }}</span>
                  }
                  <span class="fila__resumen">{{ f.reporte.motivo }}</span>
                  <span
                    class="estado"
                    [attr.data-estado]="f.reporte.resolucion ? 'resuelto' : 'pendiente'"
                  >
                    {{ f.reporte.resolucion ? 'Resuelto' : 'Pendiente' }}
                  </span>
                </button>
              </li>
            }
          </ul>
        </section>
        <article class="panel hilo" aria-labelledby="titulo-contacto-reportado">
          <button class="btn volver-lista" type="button" (click)="volver(fila.contacto.id)">
            <app-icon nombre="izquierda" [tam]="18" /> Volver a reportes
          </button>
          <header class="hilo__cabecera">
            <div class="hilo__identidad">
              <h3 id="titulo-contacto-reportado" #tituloDetalle tabindex="-1">
                Contacto #{{ fila.contacto.id }}
              </h3>
              @if (fila.publicacion; as publicacion) {
                <a class="objeto" [routerLink]="['/objeto', publicacion.id]">
                  {{ publicacion.titulo }} <app-icon nombre="derecha" [tam]="16" />
                </a>
              } @else {
                <p class="ayuda">Publicación eliminada</p>
              }
            </div>
            <span
              class="estado"
              [attr.data-estado]="fila.reporte.resolucion ? 'resuelto' : 'pendiente'"
            >
              {{ fila.reporte.resolucion ? 'Resuelto' : 'Pendiente' }}
            </span>
          </header>
          <div class="motivo">
            <h4>Motivo del reporte</h4>
            <p class="contenido">{{ fila.reporte.motivo }}</p>
          </div>
          <ol class="conversacion" tabindex="0" role="list" aria-label="Conversación reportada">
            @for (m of fila.contacto.mensajes; track $index) {
              <li
                class="burbuja"
                [class.burbuja--iniciador]="m.emisorId === fila.contacto.emisorId"
              >
                <div class="burbuja__datos">
                  <strong>Usuario #{{ m.emisorId }}</strong>
                  <time [attr.datetime]="m.creadoEn">{{ m.creadoEn | date: 'short' }}</time>
                </div>
                <p class="contenido">{{ m.contenido }}</p>
              </li>
            }
          </ol>
          <footer class="hilo__gestion">
            @if (fila.reporte.resolucion) {
              <p class="contenido" role="status">
                <strong>Decisión</strong><br />{{ fila.reporte.resolucion }}
              </p>
            } @else {
              <button class="btn btn--bosque" type="button" (click)="resolver(fila.contacto.id)">
                Resolver y cerrar contacto
              </button>
            }
          </footer>
        </article>
      </div>
    } @else {
      <app-empty-state icono="bandera" titulo="No hay mensajes reportados." />
    }
    <app-confirm-dialog />
  `,
  styleUrl: './reportes-mensajes.scss',
})
export class ReportesMensajes {
  private readonly contactos = inject(ContactosService);
  private readonly publicaciones = inject(PublicacionesService);
  private readonly injector = inject(Injector);
  private readonly dialogo = viewChild.required(ConfirmDialog);
  private readonly tituloLista = viewChild<ElementRef<HTMLElement>>('tituloLista');
  private readonly tituloDetalle = viewChild<ElementRef<HTMLElement>>('tituloDetalle');
  private readonly ejecutar = inyectarEjecutor();
  readonly contacto = input<string>();
  protected readonly seleccionado = linkedSignal(() => Number(this.contacto()) || undefined);
  protected readonly filas = computed(() =>
    this.contactos
      .reportados()
      .flatMap((contacto) =>
        contacto.reporte
          ? [
              {
                contacto,
                reporte: contacto.reporte,
                publicacion: this.publicaciones.obtener(contacto.publicacionId),
              },
            ]
          : [],
      )
      .sort(
        (a, b) =>
          Number(!!a.reporte.resolucion) - Number(!!b.reporte.resolucion) ||
          b.reporte.fecha.localeCompare(a.reporte.fecha) ||
          b.contacto.id - a.contacto.id,
      ),
  );
  protected readonly activo = computed(
    () =>
      this.filas().find(({ contacto }) => contacto.id === this.seleccionado()) ?? this.filas()[0],
  );

  protected abrir(id: number): void {
    this.seleccionado.set(id);
    afterNextRender(() => this.tituloDetalle()?.nativeElement.focus(), { injector: this.injector });
  }

  protected volver(id: number): void {
    this.seleccionado.set(undefined);
    afterNextRender(
      () => {
        const titulo = this.tituloLista()?.nativeElement;
        const fila = titulo?.parentElement?.querySelector<HTMLElement>(`[data-contacto="${id}"]`);
        (fila ?? titulo)?.focus();
      },
      { injector: this.injector },
    );
  }

  protected async resolver(id: number): Promise<void> {
    const decision = await this.dialogo().abrir({
      titulo: 'Resolver reporte de mensajes',
      texto:
        'Se cerrará el contacto y su caso de entrega, si sigue en curso. Ambas partes recibirán tu decisión.',
      confirmar: 'Resolver',
      motivo: { etiqueta: 'Decisión', minimo: 5 },
    });
    if (decision !== null) {
      this.ejecutar(() => {
        this.contactos.resolverReporte(id, decision);
        this.seleccionado.set(id);
        afterNextRender(() => this.tituloDetalle()?.nativeElement.focus(), {
          injector: this.injector,
        });
      }, 'Reporte resuelto.');
    }
  }
}
