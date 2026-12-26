import { Component, computed, input, ViewEncapsulation } from '@angular/core';
import {
  EstadoCaso,
  EstadoPublicacion,
  ETIQUETAS_ESTADO_CASO,
  ETIQUETAS_ESTADO_PUB,
  ETIQUETAS_RESULTADO,
  ResultadoCaso,
  TipoPublicacion,
} from '../../../core/models/models';

export type ValorBadge = TipoPublicacion | EstadoPublicacion | EstadoCaso | ResultadoCaso;

const ETIQUETAS: Record<ValorBadge, string> = {
  perdido: 'Perdido',
  encontrado: 'Encontrado',
  ...ETIQUETAS_ESTADO_PUB,
  ...ETIQUETAS_ESTADO_CASO,
  ...ETIQUETAS_RESULTADO,
};

const TONOS: Record<ValorBadge, 'verde' | 'cielo' | 'aviso' | 'error' | 'neutro'> = {
  perdido: 'aviso',
  encontrado: 'verde',
  pendiente: 'aviso',
  rechazada: 'error',
  retirada: 'error',
  activa: 'verde',
  archivada: 'neutro',
  resuelta: 'cielo',
  abierto: 'aviso',
  confirmada: 'verde',
  entregado: 'cielo',
  cerrado: 'neutro',
  recibido: 'verde',
  rechazado: 'error',
  expirado: 'neutro',
  otro_entregado: 'neutro',
  moderacion: 'error',
};

/** Etiqueta de tipo o estado. Shadow DOM: sus estilos están aislados (RNF03). */
@Component({
  selector: 'app-status-badge',
  encapsulation: ViewEncapsulation.ShadowDom,
  template: `<span part="etiqueta" [class]="tono()">{{ texto() }}</span>`,
  styles: `
    @use 'controles';

    :host {
      display: inline-flex;
    }

    span {
      padding: 0.1875rem 0.75rem;
      border-radius: var(--fi-radio-pill);
      font-size: 0.8125rem;
      font-weight: 500;
      line-height: 1.4;
      white-space: nowrap;
    }

    .verde {
      background: var(--fi-acento);
      color: var(--fi-bosque);
    }
    .cielo {
      background: var(--fi-info-fondo);
      color: var(--fi-info);
    }
    .aviso {
      background: var(--fi-aviso-fondo);
      color: var(--fi-aviso);
    }
    .error {
      background: var(--fi-error-fondo);
      color: var(--fi-error);
    }
    .neutro {
      background: var(--fi-superficie-2);
      color: var(--fi-suave);
    }
  `,
})
export class StatusBadge {
  readonly valor = input.required<ValorBadge>();

  protected readonly texto = computed(() => ETIQUETAS[this.valor()]);
  protected readonly tono = computed(() => TONOS[this.valor()]);
}
