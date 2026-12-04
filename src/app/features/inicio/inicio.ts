import { Component, computed, ElementRef, inject, viewChild } from '@angular/core';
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

const POR_PAGINA = 6;

/** Portada: hero, contadores, cómo funciona y explorador de publicaciones. */
@Component({
  selector: 'app-inicio',
  imports: [RouterLink, Icon, Paisaje, ItemCard, FilterBar, Pagination, EmptyState],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
})
export class Inicio {
  private readonly pubs = inject(PublicacionesService);
  protected readonly auth = inject(AuthService);

  private readonly tituloResultados = viewChild.required<ElementRef<HTMLElement>>('resultados');
  protected readonly filterBar = viewChild.required(FilterBar);

  protected readonly lista = inyectarListaFiltrada(this.pubs.activas, POR_PAGINA);

  protected readonly contadores = computed(() => {
    const activas = this.pubs.activas();
    const contador = (valor: number, uno: string, varios: string) => ({ valor, texto: valor === 1 ? uno : varios });
    return [
      contador(activas.filter((p) => p.tipo === 'perdido').length, 'objeto perdido', 'objetos perdidos'),
      contador(activas.filter((p) => p.tipo === 'encontrado').length, 'objeto encontrado', 'objetos encontrados'),
      contador(this.pubs.todas().filter((p) => p.estado === 'resuelta').length, 'publicación resuelta', 'publicaciones resueltas'),
    ];
  });

  protected readonly pasos: { titulo: string; texto: string; icono: NombreIcono }[] = [
    { titulo: 'Publica', texto: 'Cuenta qué perdiste o encontraste. Sale al instante, sin esperar aprobación.', icono: 'mas' },
    { titulo: 'Compara', texto: 'FindIt sugiere coincidencias con un porcentaje y te explica por qué se parecen.', icono: 'coincidencia' },
    { titulo: 'Verifica', texto: 'El dueño responde una pregunta que solo esa persona sabría. Quien encontró el objeto decide.', icono: 'pregunta' },
    { titulo: 'Recupera', texto: 'Al aceptar el reclamo se comparten los contactos para coordinar la entrega.', icono: 'entrega' },
  ];

  protected irAPagina(n: number): void {
    this.lista.irAPagina(n);
    const titulo = this.tituloResultados().nativeElement;
    titulo.focus({ preventScroll: true });
    titulo.scrollIntoView?.({ block: 'start' });
  }
}
