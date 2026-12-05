import { Component, computed, inject, input, linkedSignal, untracked, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { StorageService } from '../../core/services/storage.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { Icon } from '../../shared/components/icon/icon';
import { Pestana, Tabs } from '../../shared/components/tabs/tabs';
import { Moderacion } from './moderacion';
import { Reportes } from './reportes';
import { inyectarReportes } from './reportes-datos';

/** Panel de la administración (CU12): moderar publicaciones y resolver reportes. */
@Component({
  selector: 'app-admin',
  imports: [ConfirmDialog, Icon, Moderacion, Reportes, Tabs],
  template: `
    <div class="marco">
      <header class="panel portada cabeza">
        <p class="etiqueta">Administración</p>
        <div class="cabeza__fila">
          <h1>Modera <span class="gris">y resuelve reportes</span></h1>
          <button class="btn" type="button" (click)="restablecer()"><app-icon nombre="reactivar" [tam]="18" /> Restablecer datos de demostración</button>
        </div>
        <app-tabs etiqueta="Secciones de administración" [pestanas]="pestanas()" [activa]="activa()" (cambio)="cambiar($event)" />
      </header>
      <section role="tabpanel" tabindex="0" [id]="'panel-' + activa()" [attr.aria-labelledby]="'tab-' + activa()">
        <h2 class="oculto-visual">{{ activa() === 'reportes' ? 'Reportes' : 'Moderación' }}</h2>
        @if (activa() === 'reportes') {
          <app-reportes />
        } @else {
          <app-moderacion />
        }
      </section>
    </div>
    <app-confirm-dialog />
  `,
  styles: `
    h1 { font-size: clamp(2rem, 4.5vw, 3.25rem); }
    .cabeza { grid-template-columns: minmax(0, 1fr); }
    section { margin-top: var(--fi-hueco); border-radius: var(--fi-radio); }
  `,
})
export class Admin {
  private readonly pubs = inject(PublicacionesService);
  private readonly storage = inject(StorageService);
  private readonly router = inject(Router);
  private readonly reportes = inyectarReportes();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  /** ?tab= */
  readonly tab = input<string>();

  protected readonly pestanas = computed<Pestana[]>(() => [
    { id: 'moderacion', texto: 'Moderación', contador: this.pubs.todas().length, nombreContador: 'publicaciones' },
    { id: 'reportes', texto: 'Reportes', contador: this.reportes.pendientes().length },
  ]);

  /** Sin ?tab= (por ejemplo, desde un aviso) abre Reportes si hay alguno pendiente. */
  protected readonly activa = linkedSignal<string | undefined, string>({
    source: () => this.tab(),
    computation: (tab) =>
      untracked(() => {
        if (tab === 'moderacion' || tab === 'reportes') return tab;
        return this.reportes.pendientes().length ? 'reportes' : 'moderacion';
      }),
  });

  protected cambiar(id: string): void {
    this.activa.set(id);
    void this.router.navigate(['/admin'], { queryParams: { tab: id }, replaceUrl: true, scroll: 'manual' });
  }

  protected async restablecer(): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: '¿Restablecer los datos de demostración?',
      texto: 'Se borrarán las publicaciones, reclamos, avisos y cuentas creadas en este navegador, y se cerrará tu sesión.',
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
