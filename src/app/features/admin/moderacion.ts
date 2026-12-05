import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Publicacion } from '../../core/models/models';
import { AuthService } from '../../core/services/auth.service';
import { CasosService } from '../../core/services/casos.service';
import { CatalogosService } from '../../core/services/catalogos.service';
import { NotificacionesService } from '../../core/services/notificaciones.service';
import {
  ENLACE_MODERACION,
  mensajeNuevaPublicacion,
  PublicacionesService,
} from '../../core/services/publicaciones.service';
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
  imports: [DatePipe, RouterLink, ConfirmDialog, EmptyState, FilterBar, Icon, Pagination, StatusBadge],
  template: `
    <div class="panel filtros">
      <app-filter-bar [valor]="lista.filtro()" (cambio)="lista.filtrar($event)" />
      <p class="ayuda" role="status">{{ lista.total() }} {{ lista.total() === 1 ? 'publicación' : 'publicaciones' }}</p>
    </div>

    <h3 #resultados class="oculto-visual" tabindex="-1">Publicaciones, página {{ lista.pagina() }}</h3>
    @if (lista.visibles().length) {
      <ul class="filas">
        @for (p of lista.visibles(); track p.id) {
          <li class="panel">
            <div class="mini">
              @if (p.imagen; as src) {
                <img [src]="src" [alt]="p.textoAlt ?? ''" loading="lazy" />
              } @else {
                <app-icon [nombre]="catalogos.categoria(p.categoriaId)?.icono ?? 'mochila'" [tam]="36" />
              }
            </div>
            <div class="texto">
              <div class="badges">
                <app-status-badge [valor]="p.tipo" />
                <app-status-badge [valor]="p.estado" />
                @if (nuevas().has(p.id)) {
                  <span class="nueva">Nueva<span class="oculto-visual">, aún sin revisar</span></span>
                }
              </div>
              <h4><a [routerLink]="['/objeto', p.id]">{{ p.titulo }}</a></h4>
              <p>{{ p.descripcion }}</p>
              <p class="ayuda">
                {{ auth.nombreUsuario(p.usuarioId) }} · {{ catalogos.nombreCategoria(p.categoriaId) }} ·
                {{ catalogos.nombreLugar(p.lugarId) }} · {{ p.fechaEvento | date: 'dd/MM/yyyy' }}
              </p>
            </div>
            <button class="btn btn--peligro" type="button" [attr.aria-label]="'Retirar: ' + p.titulo" (click)="retirar(p)">
              <app-icon nombre="basura" [tam]="18" /> Retirar
            </button>
          </li>
        }
      </ul>
      <app-pagination [pagina]="lista.pagina()" [total]="lista.total()" [porPagina]="lista.porPagina" (cambio)="irAPagina($event)" />
    } @else {
      <app-empty-state
        titulo="No hay publicaciones con esos filtros"
        texto="Prueba con otras palabras o quita algún filtro."
        textoAccion="Limpiar filtros"
        (accion)="filterBar().limpiar()"
      />
    }
    <app-confirm-dialog />
  `,
  styleUrl: './moderacion.scss',
})
export class Moderacion {
  private readonly pubs = inject(PublicacionesService);
  private readonly casos = inject(CasosService);
  private readonly notificaciones = inject(NotificacionesService);
  protected readonly auth = inject(AuthService);
  protected readonly catalogos = inject(CatalogosService);
  private readonly ejecutar = inyectarEjecutor();
  private readonly dialogo = viewChild.required(ConfirmDialog);
  private readonly tituloResultados = viewChild.required<ElementRef<HTMLElement>>('resultados');
  protected readonly filterBar = viewChild.required(FilterBar);

  protected readonly lista = inyectarListaFiltrada(this.pubs.todas, POR_PAGINA);

  /**
   * Publicaciones cuyo aviso de "Nueva publicación" sigue sin leer para esta administración.
   * Cada aviso se asocia a la publicación más reciente con ese título y tipo creada antes que él.
   */
  protected readonly nuevas = computed(() => {
    const ids = new Set<number>();
    const pendientes = this.notificaciones.mias().filter((n) => !n.leida && n.enlace === ENLACE_MODERACION);
    for (const n of pendientes) {
      const pub = this.pubs
        .todas()
        .filter((p) => p.creadoEn <= n.creadoEn && mensajeNuevaPublicacion(p) === n.mensaje)
        .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.id - a.id)[0];
      if (pub) ids.add(pub.id);
    }
    return ids;
  });

  protected async retirar(p: Publicacion): Promise<void> {
    const reclamos = this.casos.tieneActivos(p.id) ? ' Sus reclamos en curso se cerrarán.' : '';
    const motivo = await this.dialogo().abrir({
      titulo: '¿Retirar la publicación?',
      texto: `"${p.titulo}" se eliminará y su autor recibirá el motivo.${reclamos}`,
      confirmar: 'Retirar',
      peligro: true,
      motivo: { etiqueta: 'Motivo del retiro', minimo: 5 },
    });
    if (motivo !== null) this.ejecutar(() => this.pubs.eliminar(p.id, motivo), 'Publicación retirada. Avisamos a su autor.');
  }

  protected irAPagina(n: number): void {
    this.lista.irAPagina(n);
    const titulo = this.tituloResultados().nativeElement;
    titulo.focus({ preventScroll: true });
    titulo.scrollIntoView?.({ block: 'start' });
  }
}
