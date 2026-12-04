import { Component, computed, inject, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { CoincidenciaVista, Publicacion } from '../../core/models/models';
import { CasosService } from '../../core/services/casos.service';
import { CoincidenciasService } from '../../core/services/coincidencias.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { MatchCard } from '../../shared/components/match-card/match-card';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';

/** Coincidencias de mis reportes de pérdida vigentes. */
@Component({
  selector: 'app-mis-coincidencias',
  imports: [MatchCard, EmptyState, ConfirmDialog],
  template: `
    @for (g of grupos(); track g.perdido.id) {
      <section class="grupo" [attr.aria-label]="'Coincidencias de ' + g.perdido.titulo">
        <p class="panel encabezado"><span class="ayuda">Se parecen a tu reporte</span> {{ g.perdido.titulo }}</p>
        @for (f of g.filas; track f.vista.coincidencia.id) {
          <app-match-card
            [vista]="f.vista"
            [comparar]="f.comparar"
            [reclamo]="f.reclamo"
            [descartable]="f.vista.coincidencia.estado === 'sugerida' && !f.reclamo"
            (descartar)="descartar(f.vista, g.perdido)"
          />
        }
      </section>
    } @empty {
      <app-empty-state
        icono="coincidencia"
        titulo="No hay coincidencias por ahora"
        texto="Aparecen aquí cuando alguien publica un hallazgo parecido a algo que perdiste."
        textoAccion="Explorar hallazgos"
        (accion)="explorar()"
      />
    }
    <app-confirm-dialog />
  `,
  styles: `
    .grupo { display: grid; gap: var(--fi-hueco); margin-bottom: var(--fi-hueco); }
    .encabezado { display: grid; padding-block: 1.25rem; font-size: 1.125rem; overflow-wrap: anywhere; }
  `,
})
export class MisCoincidencias {
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly coincidencias = inject(CoincidenciasService);
  private readonly router = inject(Router);
  private readonly ejecutar = inyectarEjecutor();
  private readonly dialogo = viewChild.required(ConfirmDialog);

  protected readonly grupos = computed(() =>
    this.pubs
      .mias()
      .filter((p) => p.tipo === 'perdido' && p.estado === 'activa')
      .map((perdido) => ({
        perdido,
        filas: this.pubs.coincidenciasDe(perdido.id).map((vista) => {
          const caso = this.casos.miReclamoSobre(vista.publicacion.id);
          return {
            vista,
            comparar: { objeto: vista.publicacion.id, con: perdido.id },
            reclamo: caso && (caso.resultado ?? caso.estado),
          };
        }),
      }))
      .filter((g) => g.filas.length),
  );

  protected async descartar(v: CoincidenciaVista, perdido: Publicacion): Promise<void> {
    const r = await this.dialogo().abrir({
      titulo: '¿Descartar esta coincidencia?',
      texto: `No volveremos a sugerirte "${v.publicacion.titulo}" para este reporte.`,
      confirmar: 'Descartar',
      peligro: true,
    });
    if (r !== null) {
      this.ejecutar(() => this.coincidencias.descartar(v.coincidencia.id, perdido), 'Coincidencia descartada.');
    }
  }

  protected explorar(): void {
    void this.router.navigate(['/'], { queryParams: { tipo: 'encontrado' }, fragment: 'explorar' });
  }
}
