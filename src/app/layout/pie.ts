import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Logo } from './logo';

@Component({
  selector: 'app-pie',
  imports: [RouterLink, Logo],
  template: `
    <footer class="marco">
      <div class="tarjeta tarjeta--bosque">
        <div>
          <app-logo />
          <p class="gris">Objetos perdidos y encontrados de la ESPE Sede Santo Domingo.</p>
        </div>
        <nav aria-label="Pie de página">
          <a routerLink="/" fragment="explorar">Explorar</a>
          <a routerLink="/" fragment="como-funciona">Cómo funciona</a>
        </nav>
      </div>
    </footer>
  `,
  styles: `
    
    .tarjeta { padding: clamp(1.5rem, 4vw, 3rem); flex-direction: row; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1.5rem 3rem; }
    .tarjeta > div { display: grid; gap: 0.75rem; }
    nav { display: flex; flex-wrap: wrap; gap: 0.25rem 1.5rem; }
    a { padding-block: 0.5rem; text-underline-offset: 4px; }
    a:not(:hover) { text-decoration: none; }
  `,
})
export class Pie {}
