import { Injectable, signal } from '@angular/core';

export interface Toast {
  id: number;
  texto: string;
  tipo: 'exito' | 'error' | 'info';
}

/** Mensajes breves de confirmación o error que se muestran en la esquina de la pantalla. */
@Injectable({ providedIn: 'root' })
export class ToastService {
  private contador = 0;
  readonly mensajes = signal<Toast[]>([]);

  mostrar(texto: string, tipo: Toast['tipo'] = 'exito', duracionMs = 3500): void {
    const id = ++this.contador;
    this.mensajes.update((m) => [...m, { id, texto, tipo }].slice(-3)); // máximo 3 visibles
    setTimeout(() => this.cerrar(id), duracionMs);
  }

  cerrar(id: number): void {
    this.mensajes.update((m) => m.filter((t) => t.id !== id));
  }
}
