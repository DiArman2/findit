import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Icon } from '../../shared/components/icon/icon';

@Component({
  selector: 'app-no-encontrado',
  imports: [RouterLink, Icon],
  template: `
    <section class="contenedor seccion titular">
      <p class="etiqueta">Error 404</p>
      <h1>Esta página <span class="gris">también se perdió</span></h1>
      <p class="gris">El enlace no existe o cambió de lugar.</p>
      <a class="btn" routerLink="/">
        Volver al inicio <span class="btn__flecha"><app-icon nombre="derecha" [tam]="16" /></span>
      </a>
    </section>
  `,
})
export class NoEncontrado {}
