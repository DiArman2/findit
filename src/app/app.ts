import { ViewportScroller } from '@angular/common';
import { Component, ElementRef, inject, viewChild } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map, pairwise } from 'rxjs';
import { StorageService } from './core/services/storage.service';
import { BarraInferior } from './layout/barra-inferior';
import { Cabecera } from './layout/cabecera';
import { Pie } from './layout/pie';
import { Icon } from './shared/components/icon/icon';
import { ToastContainer } from './shared/components/toast-container/toast-container';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, Cabecera, BarraInferior, Pie, Icon, ToastContainer],
  template: `
    <a class="saltar btn btn--bosque" href="#contenido" (click)="saltar($event)">Saltar al contenido</a>
    <app-cabecera />
    @if (storage.falloGuardado()) {
      <div class="contenedor">
        <p class="aviso" role="alert">
          <app-icon nombre="alerta" />
          El navegador no pudo guardar los últimos cambios (espacio lleno o modo privado). Se perderán al cerrar la página.
        </p>
      </div>
    }
    <main #contenido id="contenido" tabindex="-1"><router-outlet /></main>
    <app-pie />
    <app-barra-inferior />
    <app-toast-container />
  `,
  styleUrl: './app.scss',
})
export class App {
  protected readonly storage = inject(StorageService);
  private readonly contenido = viewChild.required<ElementRef<HTMLElement>>('contenido');
  private readonly cabecera = viewChild(Cabecera, { read: ElementRef<HTMLElement> });

  constructor() {
    inject(ViewportScroller).setOffset(() => [
      0,
      (this.cabecera()?.nativeElement.getBoundingClientRect().height ?? 0) + 8,
    ]);

    // Al cambiar de vista el foco pasa al contenido (lectores de pantalla y teclado).
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationEnd),
        map((e) => e.urlAfterRedirects.split(/[?#]/)[0]),
        pairwise(),
        filter(([antes, ahora]) => antes !== ahora),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.contenido().nativeElement.focus({ preventScroll: true }));
  }

  /** El enlace no usa el hash nativo porque <base href> lo llevaría a la portada. */
  protected saltar(evento: Event): void {
    evento.preventDefault();
    this.contenido().nativeElement.focus();
  }
}
