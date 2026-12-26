import { Component, computed, effect, inject, input, output, signal, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { FILTRO_VACIO, FiltroPublicaciones } from '../../../core/models/models';
import { CatalogosService } from '../../../core/services/catalogos.service';
import { rangoFechas } from '../../../core/utils/validators';
import { FieldError } from '../field-error/field-error';
import { Icon } from '../icon/icon';

/**
 * Búsqueda y filtros (RF04, RF05). Emite el filtro en cada cambio válido; no filtra por sí misma.
 * Shadow DOM: estilos aislados (RNF03).
 */
@Component({
  selector: 'app-filter-bar',
  encapsulation: ViewEncapsulation.ShadowDom,
  imports: [ReactiveFormsModule, Icon, FieldError],
  templateUrl: './filter-bar.html',
  styleUrl: './filter-bar.scss',
})
export class FilterBar {
  protected readonly catalogos = inject(CatalogosService);
  private readonly fb = inject(FormBuilder);

  /** Filtro vigente; permite restaurarlo desde fuera (por ejemplo, desde la URL). */
  readonly valor = input<FiltroPublicaciones>(FILTRO_VACIO);
  readonly placeholder = input('Busca por título o descripción');
  readonly mostrarBusqueda = input(true);
  readonly mostrarRestablecer = input(true);
  readonly cambio = output<FiltroPublicaciones>();

  protected readonly abierto = signal(false);
  protected readonly tipos = [
    { valor: '', texto: 'Todos' },
    { valor: 'perdido', texto: 'Perdidos' },
    { valor: 'encontrado', texto: 'Encontrados' },
  ];
  protected readonly form = this.fb.nonNullable.group(
    { ...FILTRO_VACIO },
    { validators: rangoFechas('desde', 'hasta') },
  );
  /** Permite ubicar el mismo control de búsqueda fuera de la barra. */
  readonly busqueda = this.form.controls.q;

  private readonly actual = toSignal(this.form.valueChanges, { initialValue: FILTRO_VACIO });
  /** Cuántos filtros del panel desplegable están activos. */
  protected readonly activos = computed(() => {
    const v = this.actual();
    return [v.categoriaId, v.lugarId, v.desde, v.hasta].filter(Boolean).length;
  });
  readonly hayConsulta = computed(() => !!this.actual().q);
  readonly hayFiltros = computed(() => this.activos() > 0 || !!this.actual().tipo);

  constructor() {
    let sincronizando = false;
    effect(() => {
      const v = this.valor();
      const igual = (Object.keys(v) as (keyof FiltroPublicaciones)[]).every((k) => this.form.getRawValue()[k] === v[k]);
      if (igual) return;
      sincronizando = true; // se muestra el valor sin volver a emitirlo
      this.form.setValue({ ...v });
      sincronizando = false;
    });
    this.form.valueChanges.pipe(takeUntilDestroyed()).subscribe(() => {
      if (!sincronizando && this.form.valid) this.cambio.emit(this.form.getRawValue());
    });
  }

  limpiar(): void {
    this.form.reset({ ...FILTRO_VACIO });
  }

  quitarFiltros(): void {
    this.form.reset({ ...FILTRO_VACIO, q: this.busqueda.value });
  }

  limpiarBusqueda(): void {
    if (this.form.invalid) {
      // Si hay un rango sin aplicar, conserva los filtros válidos del listado.
      this.form.reset({ ...this.valor(), q: '' });
    } else {
      this.busqueda.reset();
    }
  }
}
