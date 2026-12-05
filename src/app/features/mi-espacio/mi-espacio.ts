import { Component, computed, inject, input, linkedSignal, untracked } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { Pestana, Tabs } from '../../shared/components/tabs/tabs';
import { Avisos } from './avisos';
import { MisCoincidencias } from './mis-coincidencias';
import { MisPublicaciones } from './mis-publicaciones';
import { MisReclamos } from './mis-reclamos';
import { Perfil } from './perfil';
import { ReclamosRecibidos } from './reclamos-recibidos';

/** Espacio personal por pestañas; la pestaña va en la URL (?tab=). */
@Component({
  selector: 'app-mi-espacio',
  imports: [Tabs, Avisos, MisCoincidencias, MisPublicaciones, MisReclamos, Perfil, ReclamosRecibidos],
  template: `
    <div class="marco">
      <header class="panel portada cabeza">
        <p class="etiqueta">Mi espacio</p>
        <h1>Hola, {{ nombre() }}. <span class="gris">Todo lo tuyo, en un solo lugar</span></h1>
        <app-tabs etiqueta="Secciones de Mi espacio" [pestanas]="pestanas()" [activa]="activa()" (cambio)="cambiar($event)" />
      </header>
      <section role="tabpanel" tabindex="0" [id]="'panel-' + activa()" [attr.aria-labelledby]="'tab-' + activa()">
        <h2 class="oculto-visual">{{ titulo() }}</h2>
        @switch (activa()) {
          @case ('publicaciones') { <app-mis-publicaciones /> }
          @case ('coincidencias') { <app-mis-coincidencias /> }
          @case ('reclamos') { <app-mis-reclamos /> }
          @case ('recibidos') { <app-reclamos-recibidos /> }
          @case ('avisos') { <app-avisos /> }
          @case ('perfil') { <app-perfil /> }
        }
      </section>
    </div>
  `,
  styles: `
    h1 { font-size: clamp(2rem, 4.5vw, 3.25rem); max-width: 34ch; }
    .cabeza { grid-template-columns: minmax(0, 1fr); }
    section { margin-top: var(--fi-hueco); border-radius: var(--fi-radio); }
  `,
})
export class MiEspacio {
  private readonly auth = inject(AuthService);
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly notificaciones = inject(NotificacionesService);
  private readonly router = inject(Router);

  /** ?tab= */
  readonly tab = input<string>();

  protected readonly nombre = computed(() => this.auth.usuarioActual()?.nombre.split(' ')[0] ?? '');

  protected readonly pestanas = computed<Pestana[]>(() => {
    const avisos = { id: 'avisos', texto: 'Avisos', contador: this.notificaciones.noLeidas() };
    const perfil = { id: 'perfil', texto: 'Perfil' };
    // La administración no publica ni reclama
    if (this.auth.esAdmin()) return [avisos, perfil];

    const sugeridas = this.pubs
      .mias()
      .filter((p) => p.tipo === 'perdido' && p.estado === 'activa')
      .flatMap((p) => this.pubs.coincidenciasDe(p.id))
      .filter((v) => v.coincidencia.estado === 'sugerida' && !this.casos.miReclamoSobre(v.publicacion.id)).length;
    return [
      { id: 'publicaciones', texto: 'Mis publicaciones' },
      { id: 'coincidencias', texto: 'Coincidencias', contador: sugeridas },
      {
        id: 'reclamos',
        texto: 'Mis reclamos',
        contador: this.casos.mios().filter((c) => c.estado === 'confirmada' || c.estado === 'entregado').length,
      },
      {
        id: 'recibidos',
        texto: 'Reclamos recibidos',
        contador: this.casos.recibidos().filter((c) => c.estado === 'abierto' || c.estado === 'confirmada').length,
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
        const pendiente = ['recibidos', 'reclamos'].find((id) => lista.find((p) => p.id === id)?.contador);
        return pendiente ?? lista[0].id;
      }),
  });

  protected readonly titulo = computed(() => this.pestanas().find((p) => p.id === this.activa())?.texto ?? '');

  protected cambiar(id: string): void {
    this.activa.set(id);
    void this.router.navigate(['/mi-espacio'], { queryParams: { tab: id }, replaceUrl: true, scroll: 'manual' });
  }
}
