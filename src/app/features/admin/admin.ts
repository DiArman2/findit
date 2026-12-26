import {
  Component,
  computed,
  inject,
  input,
  linkedSignal,
  untracked,
  viewChild,
} from '@angular/core';
import { Router } from '@angular/router';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { StorageService } from '../../core/services/storage.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { Icon } from '../../shared/components/icon/icon';
import { Pestana, Tabs } from '../../shared/components/tabs/tabs';
import { ReportesMensajes } from './reportes-mensajes';
import { ContactosService } from '../../core/services/contactos.service';
import { CasosService } from '../../core/services/casos.service';
import { Moderacion } from './moderacion';
import { Reportes } from './reportes';
import { inyectarReportes } from './reportes-datos';

/** Panel de la administración (CU12): moderar publicaciones y resolver reportes. */
@Component({
  selector: 'app-admin',
  imports: [ReportesMensajes, ConfirmDialog, Icon, Moderacion, Reportes, Tabs],
  template: `
    <div
      class="marco"
      [class.marco--mensajes]="activa() === 'mensajes'"
      [class.marco--moderacion]="activa() === 'moderacion'"
    >
      <header class="panel portada cabeza">
        <div class="cabeza__fila">
          <h1>Modera <span class="gris">y resuelve reportes</span></h1>
          <details class="opciones">
            <summary class="btn">Opciones <app-icon nombre="abajo" [tam]="16" /></summary>
            <div class="opciones__contenido">
              <button class="btn btn--peligro" type="button" (click)="restablecer()">
                <app-icon nombre="reactivar" [tam]="18" /> Restablecer datos de demostración
              </button>
            </div>
          </details>
        </div>
        <app-tabs
          etiqueta="Secciones de administración"
          [pestanas]="pestanas()"
          [activa]="activa()"
          (cambio)="cambiar($event)"
        />
      </header>
      @if (activa() !== 'mensajes') {
        <div class="panel estadisticas" aria-label="Estadísticas del sistema">
          <p>
            Publicaciones: {{ totalPublicaciones() }} · Activas: {{ activas() }} · Casos cerrados:
            {{ cerrados() }}
          </p>
        </div>
      }
      <section
        role="tabpanel"
        tabindex="0"
        [id]="'panel-' + activa()"
        [attr.aria-labelledby]="'tab-' + activa()"
      >
        <h2 class="oculto-visual">
          {{
            activa() === 'mensajes'
              ? 'Mensajes reportados'
              : activa() === 'reportes'
                ? 'Reportes de casos'
                : 'Moderación'
          }}
        </h2>
        @if (activa() === 'mensajes') {
          <app-reportes-mensajes [contacto]="contacto()" />
        } @else if (activa() === 'reportes') {
          <app-reportes [caso]="caso()" />
        } @else {
          <app-moderacion [publicacion]="publicacion()" />
        }
      </section>
    </div>
    <app-confirm-dialog />
  `,
  styles: `
    .marco--mensajes {
      max-width: var(--fi-ancho);
      margin-inline: auto;
    }
    h1 {
      font-size: clamp(2rem, 4.5vw, 3.25rem);
    }
    .cabeza {
      grid-template-columns: minmax(0, 1fr);
    }
    .marco--moderacion .portada {
      padding: clamp(0.875rem, 2.5vw, 1.5rem);
      gap: 0.75rem;
    }
    .marco--moderacion h1 {
      font-size: clamp(1.75rem, 3.25vw, 2.5rem);
    }
    .marco--moderacion .estadisticas {
      margin-top: var(--fi-hueco);
      padding: 0.75rem clamp(0.875rem, 2.5vw, 1.5rem);
      font-size: 0.875rem;
    }
    .opciones {
      position: relative;
      margin-inline-start: auto;
    }
    .opciones summary {
      list-style: none;
    }
    .opciones summary::-webkit-details-marker {
      display: none;
    }
    .opciones__contenido {
      position: absolute;
      z-index: 2;
      inset: calc(100% + 0.375rem) 0 auto auto;
      width: max-content;
      max-width: min(19rem, calc(100vw - 2rem));
      padding: 0.5rem;
      border: var(--fi-borde-superficie);
      border-radius: var(--fi-radio-control);
      background: var(--fi-superficie);
      box-shadow: var(--fi-sombra);
    }
    section {
      margin-top: var(--fi-hueco);
      border-radius: var(--fi-radio);
    }
  `,
})
export class Admin {
  private readonly contactos = inject(ContactosService);
  private readonly casos = inject(CasosService);
  protected readonly pendientes = computed(
    () => this.pubs.todas().filter((p) => p.estado === 'pendiente').length,
  );
  protected readonly activas = computed(() => this.pubs.activas().length);
  protected readonly totalPublicaciones = computed(() => this.pubs.todas().length);
  protected readonly cerrados = computed(
    () => this.casos.todos().filter((c) => c.estado === 'cerrado').length,
  );
  private readonly pubs = inject(PublicacionesService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly reportes = inyectarReportes();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  /** ?tab= */
  readonly tab = input<string>();
  readonly contacto = input<string>();
  readonly caso = input<string>();
  readonly publicacion = input<string>();

  protected readonly pestanas = computed<Pestana[]>(() => [
    {
      id: 'moderacion',
      texto: 'Moderación',
      contador: this.pendientes(),
      nombreContador: 'publicaciones pendientes',
    },
    {
      id: 'mensajes',
      texto: 'Mensajes reportados',
      contador: this.contactos.reportados().filter((c) => !c.reporte?.resolucion).length,
    },
    { id: 'reportes', texto: 'Reportes de casos', contador: this.reportes.pendientes().length },
  ]);

  /** Sin ?tab= (por ejemplo, desde un aviso) abre Reportes si hay alguno pendiente. */
  protected readonly activa = linkedSignal<string | undefined, string>({
    source: () => this.tab(),
    computation: (tab) =>
      untracked(() => {
        if (tab === 'moderacion' || tab === 'reportes' || tab === 'mensajes') return tab;
        return this.reportes.pendientes().length ? 'reportes' : 'moderacion';
      }),
  });

  protected cambiar(id: string): void {
    this.activa.set(id);
    void this.router.navigate(['/admin'], {
      queryParams: { tab: id },
      replaceUrl: true,
      scroll: 'manual',
    });
  }

  protected async restablecer(): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: '¿Restablecer los datos de demostración?',
      texto:
        'Se borrarán las publicaciones, reclamos, avisos y cuentas creadas en este navegador, y se cerrará tu sesión.',
      confirmar: 'Restablecer',
      peligro: true,
    });
    if (r === null) return;
    this.storage.reiniciar();
    this.recargar();
  }

  /** La sesión también se borra: se recarga en la portada y no en /admin, que pediría iniciar sesión. */
  protected recargar(): void {
    window.location.assign(document.baseURI);
  }
}
