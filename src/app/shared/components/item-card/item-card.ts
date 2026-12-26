import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, output, ViewEncapsulation } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Publicacion } from '../../../core/models/models';
import { CatalogosService } from '../../../core/services/catalogos.service';
import { Icon, NombreIcono } from '../icon/icon';
import { StatusBadge } from '../status-badge/status-badge';

/** Botón que se muestra al pie de la tarjeta. */
export interface AccionItem {
  id: string;
  texto: string;
  icono: NombreIcono;
  peligro?: boolean;
  /** Si se indica, el botón sale deshabilitado y la tarjeta explica por qué. */
  motivo?: string;
}

/**
 * Tarjeta de una publicación. Los hallazgos van en verde bosque y las pérdidas en claro.
 * Shadow DOM: estilos aislados (RNF03). Las acciones se piden por input y se avisan por output.
 */
@Component({
  selector: 'app-item-card',
  encapsulation: ViewEncapsulation.ShadowDom,
  imports: [DatePipe, RouterLink, Icon, StatusBadge],
  template: `
    <article [class.oscura]="pub().tipo === 'encontrado' && !modoGestion()" [class.gestion]="modoGestion()">
      <div class="foto">
        @if (pub().imagen; as src) {
          <img [src]="src" [alt]="pub().textoAlt ?? ''" loading="lazy" />
        } @else {
          <app-icon [nombre]="categoria()?.icono ?? 'mochila'" [tam]="modoGestion() ? 42 : 56" />
        }
        <div class="badges">
          <app-status-badge class="tipo" [valor]="pub().tipo" />
          @if (mostrarEstado()) {
            <app-status-badge [valor]="pub().estado" />
          }
        </div>
      </div>

      <div class="cuerpo">
        <h3><a [routerLink]="['/objeto', pub().id]">{{ pub().titulo }}</a></h3>
        <p class="metadatos">
          {{ lugar() }}&ngsp;<span class="fecha">
            <span aria-hidden="true">·</span>&ngsp;
            <time
              [attr.datetime]="pub().fechaEvento"
              [attr.title]="pub().fechaEvento | date: 'longDate'"
            >{{ pub().fechaEvento | date: 'd MMM' }}.</time>
          </span>
        </p>
        <p class="descripcion">{{ pub().descripcion }}</p>
        <p class="categoria">{{ categoria()?.nombre ?? 'Sin categoría' }}</p>
        @if (acciones().length) {
          <div class="acciones">
            @for (a of acciones(); track a.id) {
              <button
                class="btn"
                type="button"
                [class.btn--peligro]="a.peligro"
                [disabled]="!!a.motivo"
                [attr.aria-describedby]="a.motivo ? 'motivo' : null"
                [attr.aria-label]="a.texto + ': ' + pub().titulo"
                (click)="accion.emit(a.id)"
              >
                <app-icon [nombre]="a.icono" [tam]="18" /> {{ a.texto }}
              </button>
            }
          </div>
          @if (motivos()) {
            <p class="motivo" id="motivo"><app-icon nombre="info" [tam]="16" /> {{ motivos() }}</p>
          }
        }
      </div>
    </article>
  `,
  styleUrl: './item-card.scss',
})
export class ItemCard {
  private readonly catalogos = inject(CatalogosService);

  readonly pub = input.required<Publicacion>();
  readonly mostrarEstado = input(false);
  readonly modoGestion = input(false);
  readonly acciones = input<readonly AccionItem[]>([]);
  /** Emite el id de la acción pulsada. */
  readonly accion = output<string>();

  protected readonly motivos = computed(() =>
    [...new Set(this.acciones().flatMap((a) => a.motivo ?? []))].join(' '),
  );
  protected readonly categoria = computed(() => this.catalogos.categoria(this.pub().categoriaId));
  protected readonly lugar = computed(() => this.catalogos.nombreLugar(this.pub().lugarId));
}
