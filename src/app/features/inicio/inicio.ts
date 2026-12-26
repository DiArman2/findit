import { afterRenderEffect, Component, computed, ElementRef, inject, signal, viewChild } from '@angular/core';
import { ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { FilterBar } from '../../shared/components/filter-bar/filter-bar';
import { Icon, NombreIcono } from '../../shared/components/icon/icon';
import { ItemCard } from '../../shared/components/item-card/item-card';
import { Pagination } from '../../shared/components/pagination/pagination';
import { inyectarListaFiltrada } from '../../shared/utils/filtro-url';
import { Paisaje } from './paisaje';

const MINIMO_POR_PAGINA = 6;

/** Portada con buscador, explorador de publicaciones y guía de recuperación. */
@Component({
  selector: 'app-inicio',
  imports: [ReactiveFormsModule, RouterLink, Icon, Paisaje, ItemCard, FilterBar, Pagination, EmptyState],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio {
  private readonly pubs = inject(PublicacionesService);
  protected readonly auth = inject(AuthService);

  private readonly tituloResultados = viewChild.required<ElementRef<HTMLElement>>('resultados');
  private readonly tituloPublicaciones = viewChild.required<ElementRef<HTMLElement>>('tituloPublicaciones');
  private readonly cuadricula = viewChild<ElementRef<HTMLUListElement>>('cuadricula');
  private readonly porPagina = signal(MINIMO_POR_PAGINA);

  protected readonly lista = inyectarListaFiltrada(this.pubs.activas, this.porPagina);

  protected readonly contadores = computed(() => {
    const activas = this.pubs.activas();
    const contador = (valor: number, uno: string, varios: string) => ({
      valor,
      texto: valor === 1 ? uno : varios,
    });
    return [
      contador(
        activas.filter((p) => p.tipo === 'perdido').length,
        'objeto perdido',
        'objetos perdidos',
      ),
      contador(
        activas.filter((p) => p.tipo === 'encontrado').length,
        'objeto encontrado',
        'objetos encontrados',
      ),
      contador(
        this.pubs.todas().filter((p) => p.estado === 'resuelta').length,
        'publicación resuelta',
        'publicaciones resueltas',
      ),
    ];
  });

  protected readonly pasos: { titulo: string; texto: string; icono: NombreIcono }[] = [
    {
      titulo: 'Busca el objeto',
      texto: 'Busca por nombre o descripción. Si no aparece, puedes publicar una pérdida.',
      icono: 'buscar',
    },
    {
      titulo: 'Contacta al autor',
      texto: 'Abre la publicación y envía una solicitud privada desde «Contactar al autor».',
      icono: 'correo',
    },
    {
      titulo: 'Verifica que es tuyo',
      texto:
        'Si el autor acepta la solicitud, aporta detalles que ayuden a quien encontró el objeto a verificar que te pertenece.',
      icono: 'pregunta',
    },
    {
      titulo: 'Coordina la entrega',
      texto: 'Cuando se apruebe la verificación, acuerden la entrega y confirma que recibiste el objeto.',
      icono: 'entrega',
    },
  ];

  constructor() {
    afterRenderEffect({
      read: (alLimpiar) => {
        const cuadricula = this.cuadricula()?.nativeElement;
        if (!cuadricula) return;

        const ajustarPagina = () => {
          const columnas = getComputedStyle(cuadricula).gridTemplateColumns.trim().split(/\s+/);
          if (!columnas.every((ancho) => /^\d+(\.\d+)?px$/.test(ancho))) return;
          // Auto-fill conserva las columnas vacías. Las páginas completas ocupan filas enteras.
          const filas = Math.max(2, Math.ceil(MINIMO_POR_PAGINA / columnas.length));
          this.porPagina.set(filas * columnas.length);
        };
        ajustarPagina();
        if (typeof ResizeObserver !== 'undefined') {
          const observador = new ResizeObserver(ajustarPagina);
          observador.observe(cuadricula);
          alLimpiar(() => observador.disconnect());
        }
      },
    });
  }

  protected irAPagina(n: number): void {
    this.lista.irAPagina(n);
    this.verResultados();
  }

  protected verResultados(desdeBuscador = false): void {
    const titulo = (desdeBuscador ? this.tituloPublicaciones() : this.tituloResultados()).nativeElement;
    titulo.focus({ preventScroll: true });
    titulo.scrollIntoView?.({ block: 'start' });
  }
}
