import { Injectable } from '@angular/core';
import { CATEGORIAS, LUGARES } from '../data/mock-data';
import { Categoria, Lugar } from '../models/models';

/** Catálogos de categorías y lugares (datos de solo lectura). */
@Injectable({ providedIn: 'root' })
export class CatalogosService {
  readonly categorias: readonly Categoria[] = CATEGORIAS;
  readonly lugares: readonly Lugar[] = LUGARES;

  categoria(id: number): Categoria | undefined {
    return this.categorias.find((c) => c.id === id);
  }

  lugar(id: number): Lugar | undefined {
    return this.lugares.find((l) => l.id === id);
  }

  nombreCategoria(id: number): string {
    return this.categoria(id)?.nombre ?? 'Sin categoría';
  }

  nombreLugar(id: number): string {
    return this.lugar(id)?.nombre ?? 'Sin lugar';
  }
}
