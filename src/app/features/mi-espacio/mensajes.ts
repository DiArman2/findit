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
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ContactosService } from '../../core/services/contactos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { CasosService } from '../../core/services/casos.service';
import { AuthService } from '../../core/services/auth.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { Icon } from '../../shared/components/icon/icon';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';
import { siguientePaso } from './casos-ui';

@Component({
  selector: 'app-mensajes',
  imports: [DatePipe, FormsModule, RouterLink, ConfirmDialog, EmptyState, Icon, StatusBadge],
  template: `
    <p class="privacidad ayuda">
      <app-icon nombre="candado" [tam]="18" />
      <span>
        Los mensajes son privados. Evita compartir datos personales antes de verificar el objeto.
        Enviar una solicitud expresa tu aceptación del contacto.
      </span>
    </p>
    @if (hilo(); as f) {
      <div class="bandeja" [class.bandeja--abierta]="seleccionado() === f.c.id">
        <section class="panel lista" aria-labelledby="titulo-conversaciones">
          <h3 id="titulo-conversaciones" #tituloLista tabindex="-1">Conversaciones</h3>
          <ul class="lista__filas">
            @for (fila of filas(); track fila.c.id) {
              <li>
                <button
                  class="fila"
                  type="button"
                  [attr.data-contacto]="fila.c.id"
                  [attr.aria-controls]="fila.c.id === f.c.id ? 'conversacion-activa' : null"
                  [attr.aria-current]="fila.c.id === f.c.id ? 'true' : null"
                  (click)="abrir(fila.c.id)"
                >
                  <span class="fila__cabecera">
                    <strong>{{ fila.otro }}</strong>
                    @if (fila.ultimo; as ultimo) {
                      <time [attr.datetime]="ultimo.creadoEn">{{
                        ultimo.creadoEn | date: 'd MMM'
                      }}</time>
                    }
                  </span>
                  <span class="fila__objeto">{{
                    fila.pub?.titulo ?? 'Publicación eliminada'
                  }}</span>
                  @if (fila.ultimo; as ultimo) {
                    <span class="fila__resumen"
                      >{{ ultimo.emisorId === usuarioId() ? 'Tú: ' : ''
                      }}{{ ultimo.contenido }}</span
                    >
                  }
                  <span class="estado" [attr.data-estado]="fila.c.estado"
                    >Contacto {{ fila.c.estado }}</span
                  >
                </button>
              </li>
            }
          </ul>
        </section>
        <article
          class="panel hilo"
          id="conversacion-activa"
          [attr.aria-labelledby]="'hilo-' + f.c.id"
        >
          <button class="btn volver-lista" type="button" (click)="volverALista(f.c.id)">
            <app-icon nombre="izquierda" [tam]="18" /> Volver a mensajes
          </button>
          <header class="hilo__cabecera">
            <div class="hilo__identidad">
              <h3 #tituloHilo tabindex="-1" [id]="'hilo-' + f.c.id">{{ f.otro }}</h3>
              @if (f.pub; as pub) {
                <a class="objeto" [routerLink]="['/objeto', pub.id]">
                  {{ pub.titulo }} <app-icon nombre="derecha" [tam]="16" />
                </a>
              } @else {
                <p class="ayuda">Publicación eliminada</p>
              }
            </div>
            <div class="estados">
              <span class="estado" [attr.data-estado]="f.c.estado">Contacto {{ f.c.estado }}</span>
              @if (f.caso; as caso) {
                <span class="estado-caso">
                  Reclamo <app-status-badge [valor]="caso.resultado ?? caso.estado" />
                </span>
              }
            </div>
          </header>
          <ol
            #historial
            class="conversacion"
            aria-label="Conversación"
            role="list"
            aria-live="polite"
            tabindex="0"
          >
            @for (m of f.c.mensajes; track $index) {
              @let propio = m.emisorId === usuarioId();
              <li class="burbuja" [class.burbuja--propia]="propio">
                <div class="burbuja__datos">
                  <strong>{{ propio ? 'Tú' : f.otro }}</strong>
                  <time [attr.datetime]="m.creadoEn">{{ m.creadoEn | date: 'short' }}</time>
                </div>
                <p class="contenido">{{ m.contenido }}</p>
              </li>
            }
          </ol>
          @if (f.puedeResponderSolicitud) {
            <div class="acciones decision">
              <button class="btn btn--bosque" type="button" (click)="aceptar(f.c.id)">
                Aceptar contacto e iniciar verificación
              </button>
              <button class="btn btn--peligro" type="button" (click)="rechazar(f.c.id)">
                Rechazar
              </button>
            </div>
          } @else if (f.puedeCancelarSolicitud) {
            <div class="acciones decision">
              <span class="ayuda">Esperando respuesta</span>
              <button class="btn" type="button" (click)="cerrar(f.c.id)">Cancelar solicitud</button>
            </div>
          }
          @if (f.caso; as caso) {
            <div class="acciones decision">
              @if (f.paso?.espera; as espera) {
                <p class="ayuda">{{ espera }}</p>
              }
              <a
                class="btn"
                [class.btn--bosque]="!!f.paso?.accion"
                routerLink="/mi-espacio"
                [queryParams]="{ tab: f.esDueno ? 'reclamos' : 'recibidos' }"
                [fragment]="'caso-' + caso.id"
                >{{ f.paso?.accion ?? 'Ver reclamo' }}</a
              >
            </div>
          }
          @if (f.puedeEnviar) {
            <form class="redactar" (submit)="$event.preventDefault(); enviar(f.c.id)">
              <label class="oculto-visual" [for]="'mensaje-' + f.c.id">Mensaje</label>
              <textarea
                class="control"
                [id]="'mensaje-' + f.c.id"
                [name]="'mensaje-' + f.c.id"
                [(ngModel)]="borradores[f.c.id]"
                placeholder="Escribe un mensaje…"
                rows="2"
                maxlength="2000"
                required
              ></textarea>
              <button class="btn btn--bosque" type="submit">
                Enviar mensaje
                <span class="btn__flecha"><app-icon nombre="derecha" [tam]="16" /></span>
              </button>
            </form>
          }
          <footer class="hilo__gestion">
            @if (!f.c.reporte || f.c.reporte.resolucion) {
              <button class="btn btn--peligro" type="button" (click)="reportar(f.c.id)">
                <app-icon nombre="bandera" [tam]="16" /> Reportar mensajes
              </button>
            }
            @if (f.c.reporte; as r) {
              <p class="ayuda" role="status">
                {{ r.resolucion ? 'Decisión: ' + r.resolucion : 'Reporte pendiente de revisión.' }}
              </p>
            }
          </footer>
        </article>
      </div>
    } @else {
      <app-empty-state
        titulo="Aún no tienes mensajes"
        texto="Abre una publicación y selecciona Contactar al autor."
      />
    }
    <app-confirm-dialog />
  `,
  styleUrl: './mensajes.scss',
})
export class Mensajes {
  private readonly contactos = inject(ContactosService);
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly auth = inject(AuthService);
  private readonly ejecutar = inyectarEjecutor();
  private readonly injector = inject(Injector);
  private readonly dialogo = viewChild.required(ConfirmDialog);
  private readonly tituloHilo = viewChild<ElementRef<HTMLElement>>('tituloHilo');
  private readonly tituloLista = viewChild<ElementRef<HTMLElement>>('tituloLista');
  private readonly historial = viewChild<ElementRef<HTMLOListElement>>('historial');
  protected readonly usuarioId = computed(() => this.auth.usuarioActual()?.id);
  readonly contacto = input<string>();
  protected readonly seleccionado = linkedSignal(() => Number(this.contacto()) || undefined);
  protected readonly borradores: Record<number, string> = {};
  protected readonly filas = computed(() =>
    this.contactos
      .mios()
      .map((c) => {
        const pub = this.pubs.obtener(c.publicacionId);
        const caso = c.casoId ? this.casos.obtener(c.casoId) : undefined;
        const esDueno = !!caso && caso.reclamanteId === this.usuarioId();
        const activa = pub?.estado === 'activa';
        const pendiente = activa && c.estado === 'pendiente';
        return {
          c,
          pub,
          caso,
          ultimo: c.mensajes.at(-1),
          otro: this.auth.nombreUsuario(
            c.emisorId === this.usuarioId() ? c.receptorId : c.emisorId,
          ),
          esDueno,
          paso: caso ? siguientePaso(caso, esDueno) : undefined,
          puedeResponderSolicitud: pendiente && c.receptorId === this.usuarioId(),
          puedeCancelarSolicitud: pendiente && c.emisorId === this.usuarioId(),
          puedeEnviar:
            activa &&
            (c.estado === 'pendiente' || c.estado === 'aceptado') &&
            caso?.estado !== 'cerrado',
        };
      })
      .sort((a, b) => Number(b.puedeResponderSolicitud) - Number(a.puedeResponderSolicitud)),
  );
  protected readonly hilo = computed(
    () => this.filas().find(({ c }) => c.id === this.seleccionado()) ?? this.filas()[0],
  );

  constructor() {
    afterNextRender(() => this.irAlUltimoMensaje());
  }

  protected abrir(id: number): void {
    this.seleccionado.set(id);
    afterNextRender(
      () => {
        this.irAlUltimoMensaje();
        this.tituloHilo()?.nativeElement.focus();
      },
      { injector: this.injector },
    );
  }

  protected volverALista(id: number): void {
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

  private irAlUltimoMensaje(): void {
    const historial = this.historial()?.nativeElement;
    if (historial) historial.scrollTop = historial.scrollHeight;
  }

  protected enviar(id: number): void {
    this.ejecutar(() => {
      this.contactos.enviar(id, this.borradores[id] ?? '');
      this.borradores[id] = '';
      afterNextRender(() => this.irAlUltimoMensaje(), { injector: this.injector });
    }, 'Mensaje enviado.');
  }
  protected aceptar(id: number): void {
    this.ejecutar(
      () => this.contactos.aceptar(id),
      'Contacto aceptado. Continúa con la verificación.',
    );
  }
  protected rechazar(id: number): void {
    this.ejecutar(() => this.contactos.rechazar(id), 'Contacto rechazado.');
  }
  protected cerrar(id: number): void {
    this.ejecutar(() => this.contactos.cerrar(id), 'Contacto cerrado.');
  }
  protected async reportar(id: number): Promise<void> {
    const motivo = await this.dialogo().abrir({
      titulo: 'Reportar mensajes',
      texto: 'La administración podrá revisar esta conversación para resolver el problema.',
      confirmar: 'Reportar',
      motivo: { etiqueta: 'Describe el problema', minimo: 10 },
    });
    if (motivo !== null)
      this.ejecutar(() => this.contactos.reportar(id, motivo), 'Reporte enviado.');
  }
}
