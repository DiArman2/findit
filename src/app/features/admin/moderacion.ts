import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, input, signal, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Publicacion } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { CatalogosService } from '../../core/services/catalogos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ConfirmDialog } from '../../shared/components/confirm-dialog/confirm-dialog';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { FilterBar } from '../../shared/components/filter-bar/filter-bar';
import { Icon } from '../../shared/components/icon/icon';
import { Pagination } from '../../shared/components/pagination/pagination';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';
import { inyectarListaFiltrada } from '../../shared/utils/filtro-url';

const POR_PAGINA = 6;

/** Todas las publicaciones, en cualquier estado, con la descripción completa para poder moderar. */
@Component({
  selector: 'app-moderacion',
  imports: [
    DatePipe,
    RouterLink,
    ConfirmDialog,
    EmptyState,
    FilterBar,
    Icon,
    Pagination,
    StatusBadge,
  ],
  template: `
    @if (publicacion()) {
      <div class="panel filtros">
        <a class="btn" routerLink="/admin" [queryParams]="{ tab: 'moderacion' }"
          >Ver todas las publicaciones</a
        >
      </div>
    } @else {
      <div class="panel filtros">
        <div class="estados" role="group" aria-label="Estado de la publicación">
          <button
            class="btn"
            type="button"
            [attr.aria-pressed]="estado() === ''"
            (click)="cambiarEstado('')"
          >
            Todas
          </button>
          <button
            class="btn"
            type="button"
            [attr.aria-pressed]="estado() === 'pendiente'"
            (click)="cambiarEstado('pendiente')"
          >
            Pendientes
          </button>
          <label class="oculto-visual" for="estado-moderacion"
            >Otros estados de la publicación</label
          >
          <select
            id="estado-moderacion"
            class="control"
            [value]="estado() === 'pendiente' ? '' : estado()"
            (change)="cambiarEstado($any($event.target).value)"
          >
            <option value="" disabled>Otros estados</option>
            <option value="activa">Activas</option>
            <option value="archivada">Archivadas</option>
            <option value="rechazada">Rechazadas</option>
            <option value="retirada">Retiradas</option>
            <option value="resuelta">Resueltas</option>
          </select>
        </div>
        <app-filter-bar [valor]="lista.filtro()" (cambio)="lista.filtrar($event)" />
        <p class="ayuda" role="status">
          {{ lista.total() }} {{ lista.total() === 1 ? 'publicación' : 'publicaciones' }}
        </p>
      </div>
    }

    <h3 #resultados class="oculto-visual" tabindex="-1">
      Publicaciones, página {{ lista.pagina() }}
    </h3>
    @if (lista.visibles().length) {
      <ul class="filas">
        @for (p of lista.visibles(); track p.id) {
          <li class="panel" [id]="'publicacion-' + p.id" tabindex="-1">
            <div class="mini">
              @if (p.imagen; as src) {
                <img [src]="src" [alt]="p.textoAlt ?? ''" loading="lazy" />
              } @else {
                <app-icon
                  [nombre]="catalogos.categoria(p.categoriaId)?.icono ?? 'mochila'"
                  [tam]="36"
                />
              }
            </div>
            <div class="texto">
              <div class="badges">
                <app-status-badge [valor]="p.tipo" />
                <app-status-badge [valor]="p.estado" />
                @if (nuevas().has(p.id)) {
                  <span class="nueva"
                    >Nueva<span class="oculto-visual">, aún sin revisar</span></span
                  >
                }
              </div>
              <h4>
                <a [routerLink]="['/objeto', p.id]">{{ p.titulo }}</a>
              </h4>
              <p>{{ p.descripcion }}</p>
              <p class="ayuda">
                {{ auth.nombreUsuario(p.usuarioId) }} ·
                {{ catalogos.nombreCategoria(p.categoriaId) }} ·
                {{ catalogos.nombreLugar(p.lugarId) }} · {{ p.fechaEvento | date: 'dd/MM/yyyy' }}
              </p>
            </div>
            @if (p.estado === 'pendiente') {
              <button class="btn btn--bosque" type="button" (click)="aprobar(p)">Aprobar</button>
              <button class="btn btn--peligro" type="button" (click)="rechazar(p)">Rechazar</button>
            }
            @if (p.motivoModeracion) {
              <p>Motivo: {{ p.motivoModeracion }}</p>
            }
            @if (p.estado === 'activa') {
              <button
                class="btn btn--peligro"
                type="button"
                [attr.aria-label]="'Retirar: ' + p.titulo"
                (click)="retirar(p)"
              >
                <app-icon nombre="basura" [tam]="18" /> Retirar
              </button>
            }
          </li>
        }
      </ul>
      <app-pagination
        [pagina]="lista.pagina()"
        [total]="lista.total()"
        [porPagina]="lista.porPagina()"
        (cambio)="irAPagina($event)"
      />
    } @else if (publicacion()) {
      <app-empty-state titulo="La publicación ya no está disponible" />
    } @else {
      <app-empty-state
        titulo="No hay publicaciones con esos filtros"
        texto="Prueba con otras palabras o quita algún filtro."
        textoAccion="Limpiar filtros"
        (accion)="estado.set(''); filterBar().limpiar()"
      />
    }
    <app-confirm-dialog />
  `,
  styleUrl: './moderacion.scss',
})
export class Moderacion {
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  protected readonly auth = inject(AuthService);
  protected readonly catalogos = inject(CatalogosService);
  private readonly ejecutar = inyectarEjecutor();
  private readonly dialogo = viewChild.required(ConfirmDialog);
  private readonly tituloResultados = viewChild.required<ElementRef<HTMLElement>>('resultados');
  protected readonly filterBar = viewChild.required(FilterBar);

  protected readonly estado = signal('');
  readonly publicacion = input<string>();
  private readonly publicaciones = computed(() =>
    this.pubs
      .todas()
      .filter((p) =>
        this.publicacion()
          ? p.id === Number(this.publicacion())
          : !this.estado() || p.estado === this.estado(),
      )
      .sort(
        (a, b) =>
          Number(b.estado === 'pendiente') - Number(a.estado === 'pendiente') || b.id - a.id,
      ),
  );
  protected readonly lista = inyectarListaFiltrada(this.publicaciones, POR_PAGINA);

  protected readonly nuevas = computed(
    () =>
      new Set(
        this.pubs
          .todas()
          .filter((p) => p.estado === 'pendiente')
          .map((p) => p.id),
      ),
  );

  protected cambiarEstado(estado: string): void {
    this.estado.set(estado);
    this.lista.irAPagina(1);
  }

  protected aprobar(p: Publicacion): void {
    this.ejecutar(() => this.pubs.aprobar(p.id), 'Publicación aprobada. Avisamos a su autor.');
  }
  protected async rechazar(p: Publicacion): Promise<void> {
    const motivo = await this.dialogo().abrir({
      titulo: 'Rechazar publicación',
      texto: p.titulo,
      confirmar: 'Rechazar',
      motivo: { etiqueta: 'Motivo del rechazo', minimo: 5 },
    });
    if (motivo !== null)
      this.ejecutar(
        () => this.pubs.rechazar(p.id, motivo),
        'Publicación rechazada. Avisamos a su autor.',
      );
  }

  protected async retirar(p: Publicacion): Promise<void> {
    const reclamos = this.casos.tieneActivos(p.id) ? ' Sus reclamos en curso se cerrarán.' : '';
    const motivo = await this.dialogo().abrir({
      titulo: '¿Retirar la publicación?',
      texto: `"${p.titulo}" se eliminará y su autor recibirá el motivo.${reclamos}`,
      confirmar: 'Retirar',
      peligro: true,
      motivo: { etiqueta: 'Motivo del retiro', minimo: 5 },
    });
    if (motivo !== null)
      this.ejecutar(
        () => this.pubs.eliminar(p.id, motivo),
        'Publicación retirada. Avisamos a su autor.',
      );
  }

  protected irAPagina(n: number): void {
    this.lista.irAPagina(n);
    const titulo = this.tituloResultados().nativeElement;
    titulo.focus({ preventScroll: true });
    titulo.scrollIntoView?.({ block: 'start' });
  }
}
