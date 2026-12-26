import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { Pestana, Tabs } from '../../shared/components/tabs/tabs';
import { Mensajes } from './mensajes';
import { ContactosService } from '../../core/services/contactos.service';
import { Avisos } from './avisos';
import { MisCoincidencias } from './mis-coincidencias';
import { MisPublicaciones } from './mis-publicaciones';
import { MisReclamos } from './mis-reclamos';
import { Perfil } from './perfil';
import { ReclamosRecibidos } from './reclamos-recibidos';

/** Espacio personal por pestañas; la pestaña va en la URL (?tab=). */
@Component({
  selector: 'app-mi-espacio',
  imports: [
    Mensajes,
    Tabs,
    Avisos,
    MisCoincidencias,
    MisPublicaciones,
    MisReclamos,
    Perfil,
    ReclamosRecibidos,
  ],
  template: `
    <div class="marco" [class.marco--mensajes]="activa() === 'mensajes'">
      <header class="panel portada cabeza">
        <p class="etiqueta">Mi espacio</p>
        <h1>Hola, {{ nombre() }}. <span class="gris">Todo lo tuyo, en un solo lugar</span></h1>
        <app-tabs
          [class.pestanas--desktop]="!soloAvisosYPerfil()"
          etiqueta="Secciones de Mi espacio"
          [pestanas]="pestanas()"
          [activa]="activa()"
          (cambio)="cambiar($event)"
        />
        @if (!soloAvisosYPerfil()) {
          <nav class="secciones-moviles" aria-label="Secciones de Mi espacio">
            <div class="secciones-principales">
              @for (seccion of principales(); track seccion.id) {
                <button
                  class="btn"
                  type="button"
                  [class.btn--bosque]="
                    seccion.id === activa() || (seccion.id === 'reclamos' && enReclamos())
                  "
                  [attr.aria-current]="
                    seccion.id === activa() || (seccion.id === 'reclamos' && enReclamos())
                      ? 'true'
                      : null
                  "
                  (click)="cambiar(seccion.id)"
                >
                  {{ seccion.texto }}
                  @if (seccion.contador) {
                    <span class="cuenta-movil"
                      >{{ seccion.contador }}<span class="oculto-visual"> pendientes</span></span
                    >
                  }
                </button>
              }
            </div>
            @if (enReclamos()) {
              <div class="secciones-reclamos" role="group" aria-label="Tipo de reclamo">
                @for (seccion of reclamos(); track seccion.id) {
                  <button
                    class="btn"
                    type="button"
                    [attr.aria-current]="activa() === seccion.id ? 'true' : null"
                    (click)="cambiar(seccion.id)"
                  >
                    {{ seccion.texto }}
                    @if (seccion.contador) {
                      <span class="cuenta-movil"
                        >{{ seccion.contador }}<span class="oculto-visual"> pendientes</span></span
                      >
                    }
                  </button>
                }
              </div>
            }
            <label class="oculto-visual" for="mas-secciones">Más secciones de Mi espacio</label>
            <select
              id="mas-secciones"
              class="control"
              (change)="cambiar($any($event.target).value)"
            >
              <option value="" [selected]="!seccionAdicional()" disabled>Más secciones</option>
              @for (seccion of adicionales(); track seccion.id) {
                <option [value]="seccion.id" [selected]="activa() === seccion.id">
                  {{ seccion.texto }}{{ seccion.contador ? ' (' + seccion.contador + ')' : '' }}
                </option>
              }
            </select>
          </nav>
        }
      </header>
      <section
        role="tabpanel"
        tabindex="0"
        [id]="'panel-' + activa()"
        aria-labelledby="titulo-seccion-mi-espacio"
      >
        <h2 class="oculto-visual" id="titulo-seccion-mi-espacio">{{ titulo() }}</h2>
        @switch (activa()) {
          @case ('mensajes') {
            <app-mensajes [contacto]="contacto()" />
          }
          @case ('publicaciones') {
            <app-mis-publicaciones />
          }
          @case ('coincidencias') {
            <app-mis-coincidencias />
          }
          @case ('reclamos') {
            <app-mis-reclamos />
          }
          @case ('recibidos') {
            <app-reclamos-recibidos />
          }
          @case ('avisos') {
            <app-avisos />
          }
          @case ('perfil') {
            <app-perfil />
          }
        }
      </section>
    </div>
  `,
  styles: `
    .marco--mensajes {
      max-width: var(--fi-ancho);
      margin-inline: auto;
    }
    h1 {
      font-size: clamp(2rem, 4.5vw, 3.25rem);
      max-width: 34ch;
    }
    .cabeza {
      grid-template-columns: minmax(0, 1fr);
    }
    section {
      margin-top: var(--fi-hueco);
      border-radius: var(--fi-radio);
    }
    .secciones-moviles {
      display: none;
    }

    @media (max-width: 767px) {
      .pestanas--desktop {
        display: none;
      }
      .secciones-moviles {
        display: grid;
        gap: 0.5rem;
        min-width: 0;
      }
      .secciones-principales,
      .secciones-reclamos {
        display: grid;
        grid-template-columns: repeat(3, minmax(0, 1fr));
        gap: 0.375rem;
      }
      .secciones-reclamos {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }
      .secciones-moviles button {
        gap: 0.25rem;
        flex-wrap: wrap;
        padding: 0.375rem;
        min-width: 0;
        font-size: 0.875rem;
        overflow-wrap: anywhere;
      }
      .secciones-reclamos [aria-current='true'] {
        border-color: var(--fi-bosque);
        background: var(--fi-acento-suave);
        color: var(--fi-bosque);
      }
      .cuenta-movil {
        min-width: 1.25rem;
        padding: 0.0625rem 0.3125rem;
        border-radius: var(--fi-radio-pill);
        background: var(--fi-acento);
        color: var(--fi-bosque);
        font-size: 0.75rem;
      }
      #mas-secciones {
        border-radius: var(--fi-radio-pill);
      }
    }
  `,
})
export class MiEspacio {
  private readonly contactos = inject(ContactosService);
  private readonly auth = inject(AuthService);
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly notificaciones = inject(NotificacionesService);
  private readonly router = inject(Router);

  /** ?tab= */
  readonly tab = input<string>();
  readonly contacto = input<string>();

  protected readonly nombre = computed(() => this.auth.usuarioActual()?.nombre.split(' ')[0] ?? '');
  protected readonly soloAvisosYPerfil = computed(() => this.auth.esAdmin());

  protected readonly pestanas = computed<Pestana[]>(() => {
    const avisos = { id: 'avisos', texto: 'Avisos', contador: this.notificaciones.noLeidas() };
    const perfil = { id: 'perfil', texto: 'Perfil' };
    // La administración no publica ni reclama
    if (this.soloAvisosYPerfil()) return [avisos, perfil];

    const sugeridas = this.pubs
      .mias()
      .filter((p) => p.tipo === 'perdido' && p.estado === 'activa')
      .flatMap((p) => this.pubs.coincidenciasDe(p.id))
      .filter(
        (v) => v.coincidencia.estado === 'sugerida' && !this.casos.miReclamoSobre(v.publicacion.id),
      ).length;
    return [
      {
        id: 'mensajes',
        texto: 'Mensajes',
        contador: this.contactos
          .mios()
          .filter((c) => c.estado === 'pendiente' && c.receptorId === this.auth.usuarioActual()?.id)
          .length,
      },
      { id: 'publicaciones', texto: 'Mis publicaciones' },
      { id: 'coincidencias', texto: 'Coincidencias', contador: sugeridas },
      {
        id: 'reclamos',
        texto: 'Mis reclamos',
        contador: this.casos
          .mios()
          .filter((c) => c.estado === 'confirmada' || c.estado === 'entregado').length,
      },
      {
        id: 'recibidos',
        texto: 'Reclamos recibidos',
        contador: this.casos
          .recibidos()
          .filter((c) => c.estado === 'abierto' || c.estado === 'confirmada').length,
      },
      avisos,
      perfil,
    ];
  });

  /**
   * Sin ?tab= (por ejemplo, desde un aviso) se abre donde hay reclamos pendientes, y la administración
   * en Avisos. Se decide solo al entrar: resolver un pendiente no cambia de pestaña.
   */
  protected readonly activa = linkedSignal<string | undefined, string>({
    source: () => this.tab(),
    computation: (tab) =>
      untracked(() => {
        const lista = this.pestanas();
        if (tab && lista.some((p) => p.id === tab)) return tab;
        // La administración solo tiene avisos y perfil: entra directo a sus avisos
        if (this.auth.esAdmin()) return 'avisos';
        const pendiente = ['mensajes', 'recibidos', 'reclamos'].find(
          (id) => lista.find((p) => p.id === id)?.contador,
        );
        return pendiente ?? 'publicaciones';
      }),
  });

  protected readonly titulo = computed(
    () => this.pestanas().find((p) => p.id === this.activa())?.texto ?? '',
  );
  protected readonly enReclamos = computed(() => ['reclamos', 'recibidos'].includes(this.activa()));
  protected readonly reclamos = computed(() =>
    this.pestanas().filter((pestana) => ['reclamos', 'recibidos'].includes(pestana.id)),
  );
  protected readonly principales = computed(() =>
    this.pestanas()
      .filter((pestana) => ['mensajes', 'publicaciones', 'reclamos'].includes(pestana.id))
      .map((pestana) =>
        pestana.id === 'reclamos'
          ? {
              ...pestana,
              texto: 'Reclamos',
              contador: this.reclamos().reduce((total, item) => total + (item.contador ?? 0), 0),
            }
          : pestana,
      ),
  );
  protected readonly adicionales = computed(() =>
    this.pestanas().filter((pestana) => ['coincidencias', 'avisos', 'perfil'].includes(pestana.id)),
  );
  protected readonly seccionAdicional = computed(
    () => this.adicionales().find((pestana) => pestana.id === this.activa())?.id ?? '',
  );

  protected cambiar(id: string): void {
    this.activa.set(id);
    void this.router.navigate(['/mi-espacio'], {
      queryParams: { tab: id },
      replaceUrl: true,
      scroll: 'manual',
    });
  }
}
