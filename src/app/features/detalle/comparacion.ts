import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { Coincidencia, Publicacion } from '../../core/models/models';
import { CatalogosService } from '../../core/services/catalogos.service';
import { MatchBreakdown } from '../../shared/components/match-breakdown/match-breakdown';
import { ScoreRing } from '../../shared/components/score-ring/score-ring';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { fragmentar, palabrasComunes } from '../../shared/utils/resaltar';

/** Compara mi publicación con la que coincide, resaltando las palabras en común. */
@Component({
  selector: 'app-comparacion',
  imports: [DatePipe, ScoreRing, MatchBreakdown, StatusBadge],
  template: `
    <div class="panel cabeza malla">
      <p class="etiqueta">Comparación</p>
      <div class="cabeza__fila">
        <h2>¿Es el mismo objeto? <span class="gris">Compáralos lado a lado</span></h2>
        <p class="ayuda">Es solo una sugerencia. Las palabras resaltadas aparecen en ambas publicaciones.</p>
      </div>
    </div>
    <div class="lados">
      @for (l of lados(); track l.pub.id) {
        <article class="tarjeta">
          <p class="etiqueta">{{ l.etiqueta }}</p>
          <app-status-badge [valor]="l.pub.tipo" />
          @if (l.pub.imagen; as src) { <img [src]="src" [alt]="l.pub.textoAlt ?? ''" /> }
          <h3>@for (f of l.titulo; track $index) {@if (f.comun) {<mark>{{ f.texto }}</mark>} @else {<span>{{ f.texto }}</span>}}</h3>
          <p class="texto">@for (f of l.descripcion; track $index) {@if (f.comun) {<mark>{{ f.texto }}</mark>} @else {<span>{{ f.texto }}</span>}}</p>
          <dl class="ficha">
            <dt>Categoría</dt><dd>{{ catalogos.nombreCategoria(l.pub.categoriaId) }}</dd>
            <dt>Lugar</dt><dd>{{ catalogos.nombreLugar(l.pub.lugarId) }}</dd>
            <dt>Fecha</dt><dd>{{ l.pub.fechaEvento | date: 'dd/MM/yyyy' }}</dd>
          </dl>
        </article>
      }
      <div class="tarjeta tarjeta--bosque puntaje">
        <app-score-ring [valor]="coincidencia().puntaje" [tam]="140" />
        <app-match-breakdown [desglose]="coincidencia().desglose" />
      </div>
    </div>
  `,
  styles: `
    .lados { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr)); gap: var(--fi-hueco); margin-top: var(--fi-hueco); }
    .tarjeta { min-width: 0; overflow-wrap: anywhere; }
    mark { padding: 0 0.125em; border-radius: 4px; background: var(--fi-acento); color: var(--fi-bosque); }
    .texto { white-space: pre-line; }
    img { max-height: 14rem; border-radius: var(--fi-radio-control); }
    .puntaje { --fi-anillo: var(--fi-acento); --fi-anillo-pista: rgb(255 255 255 / 15%); --fi-anillo-texto: var(--fi-sobre-bosque-suave); align-items: center; justify-content: center; gap: 1.5rem; }
    app-match-breakdown { width: 100%; }
  `,
})
export class Comparacion {
  protected readonly catalogos = inject(CatalogosService);

  /** Publicación del usuario actual. */
  readonly mia = input.required<Publicacion>();
  readonly otra = input.required<Publicacion>();
  readonly coincidencia = input.required<Coincidencia>();

  protected readonly lados = computed(() => {
    const [a, b] = [this.mia(), this.otra()];
    const comunes = palabrasComunes(`${a.titulo} ${a.descripcion}`, `${b.titulo} ${b.descripcion}`);
    const lado = (pub: Publicacion, etiqueta: string) => ({
      pub,
      etiqueta,
      titulo: fragmentar(pub.titulo, comunes),
      descripcion: fragmentar(pub.descripcion, comunes),
    });
    return [
      lado(a, a.tipo === 'perdido' ? 'Tu reporte' : 'Tu hallazgo'),
      lado(b, b.tipo === 'perdido' ? 'El reporte de pérdida' : 'El hallazgo'),
    ];
  });
}
