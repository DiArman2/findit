import {
  afterNextRender,
  Component,
  computed,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../core/services/auth.service';
import { NotificacionesService } from '../core/services/notificaciones.service';
import { Icon } from '../shared/components/icon/icon';
import { Logo } from './logo';

/**
 * Navegación superior fija (los enlaces se ocultan en móvil, donde manda la barra inferior).
 * Con sesión, a la derecha hay un chip con el nombre que abre el menú de la cuenta
 * (patrón "menu button" de WAI-ARIA: flechas, Inicio/Fin, Escape y clic fuera).
 */
@Component({
  selector: 'app-cabecera',
  imports: [RouterLink, RouterLinkActive, Icon, Logo],
  host: {
    '[class.desplazada]': 'desplazada()',
    '(window:scroll)': 'alDesplazar()',
    '(document:click)': 'alClicFuera($event)',
  },
  template: `
    <header class="contenedor barra">
      <a class="marca" routerLink="/" aria-label="FindIt, ir al inicio"><app-logo /></a>

      <nav aria-label="Principal">
        <ul>
          <li>
            <a routerLink="/" routerLinkActive="activo" ariaCurrentWhenActive="page" [routerLinkActiveOptions]="{ exact: true }">Inicio</a>
          </li>
          <li><a routerLink="/" fragment="explorar">Explorar</a></li>
          @if (puedePublicar()) {
            <li>
              <a routerLink="/publicar" routerLinkActive="activo" ariaCurrentWhenActive="page">Publicar</a>
            </li>
          }
          @if (auth.esAdmin()) {
            <li>
              <a routerLink="/admin" routerLinkActive="activo" ariaCurrentWhenActive="page">Administración</a>
            </li>
          } @else if (auth.autenticado()) {
            <li>
              <a routerLink="/mi-espacio" routerLinkActive="activo" ariaCurrentWhenActive="page">
                Mi espacio
                @if (avisos.noLeidas(); as n) {
                  <span class="contador">{{ n }}<span class="oculto-visual"> avisos sin leer</span></span>
                }
              </a>
            </li>
          } @else {
            <li><a routerLink="/" fragment="como-funciona">Cómo funciona</a></li>
          }
        </ul>
      </nav>

      <div class="lado">
        @if (auth.autenticado()) {
          <a
            class="campana"
            routerLink="/mi-espacio"
            [queryParams]="{ tab: 'avisos' }"
            [attr.aria-label]="etiquetaAvisos()"
            [title]="etiquetaAvisos()"
          >
            <app-icon nombre="campana" [tam]="20" />
            @if (globo(); as g) {
              <span class="globo" aria-hidden="true">{{ g }}</span>
            }
          </a>
          <div class="cuenta" #cuenta>
            <button
              #disparador
              class="chip"
              type="button"
              id="boton-cuenta"
              aria-haspopup="menu"
              aria-controls="menu-cuenta"
              [attr.aria-expanded]="abierto()"
              (click)="alternar()"
              (keydown)="teclaDisparador($event)"
            >
              <span class="inicial" aria-hidden="true">{{ inicial() }}</span>
              <span class="oculto-visual">Cuenta de </span>
              <span class="nombre">{{ nombreCorto() }}</span>
              <app-icon class="flecha" nombre="abajo" [tam]="16" />
            </button>

            <ul
              #menu
              class="menu"
              id="menu-cuenta"
              role="menu"
              aria-labelledby="boton-cuenta"
              [hidden]="!abierto()"
              (keydown)="teclaMenu($event)"
            >
              <!-- La administración llega a su panel desde la navegación; aquí solo sus avisos -->
              @if (!auth.esAdmin()) {
                <li role="none">
                  <a role="menuitem" tabindex="-1" routerLink="/mi-espacio" (click)="cerrar()">
                    <app-icon nombre="usuario" [tam]="18" /> Mi espacio
                  </a>
                </li>
              }
              <li role="none">
                <a role="menuitem" tabindex="-1" routerLink="/mi-espacio" [queryParams]="{ tab: 'avisos' }" (click)="cerrar()">
                  <app-icon nombre="campana" [tam]="18" /> Avisos
                  @if (avisos.noLeidas(); as n) {
                    <span class="contador">{{ n }}<span class="oculto-visual"> sin leer</span></span>
                  }
                </a>
              </li>
              <li role="separator" class="separador"></li>
              <li role="none">
                <button role="menuitem" tabindex="-1" type="button" (click)="salir()">
                  <app-icon nombre="salir" [tam]="18" /> Cerrar sesión
                </button>
              </li>
            </ul>
          </div>
        } @else {
          <a class="btn principal" routerLink="/login">
            Iniciar sesión
            <span class="btn__flecha"><app-icon nombre="derecha" [tam]="16" /></span>
          </a>
        }
      </div>
    </header>
  `,
  styleUrl: './cabecera.scss',
})
export class Cabecera {
  protected readonly auth = inject(AuthService);
  protected readonly avisos = inject(NotificacionesService);
  private readonly router = inject(Router);
  private readonly injector = inject(Injector);

  private readonly cuenta = viewChild<ElementRef<HTMLElement>>('cuenta');
  private readonly disparador = viewChild<ElementRef<HTMLButtonElement>>('disparador');
  private readonly menu = viewChild<ElementRef<HTMLElement>>('menu');

  protected readonly abierto = signal(false);
  protected readonly desplazada = signal(false);

  protected readonly puedePublicar = computed(() => this.auth.autenticado() && !this.auth.esAdmin());
  /** Primer nombre de la persona; la administración aparece como "Admin". */
  protected readonly nombreCorto = computed(() => {
    const u = this.auth.usuarioActual();
    if (!u) return '';
    return this.auth.esAdmin() ? 'Admin' : u.nombre.trim().split(/\s+/)[0];
  });
  /** Número del globo de la campana: vacío en 0 (el globo se oculta) y "9+" desde diez. */
  protected readonly globo = computed(() => {
    const n = this.avisos.noLeidas();
    return n > 9 ? '9+' : n > 0 ? String(n) : '';
  });
  protected readonly etiquetaAvisos = computed(() => {
    const n = this.avisos.noLeidas();
    if (n === 0) return 'Sin avisos nuevos';
    return n === 1 ? '1 aviso sin leer' : `${n} avisos sin leer`;
  });
  protected readonly inicial = computed(() => this.nombreCorto().charAt(0).toLocaleUpperCase('es'));

  constructor() {
    this.router.events
      .pipe(
        filter((e) => e instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.abierto.set(false));
  }

  protected alDesplazar(): void {
    this.desplazada.set(window.scrollY > 4);
  }

  protected alternar(): void {
    if (this.abierto()) this.cerrar();
    else this.abrir('primero');
  }

  protected cerrar(devolverFoco = false): void {
    this.abierto.set(false);
    if (devolverFoco) this.disparador()?.nativeElement.focus();
  }

  protected alClicFuera(evento: MouseEvent): void {
    if (!this.abierto()) return;
    const dentro = this.cuenta()?.nativeElement.contains(evento.target as Node);
    if (!dentro) this.cerrar();
  }

  protected teclaDisparador(evento: KeyboardEvent): void {
    if (evento.key === 'ArrowDown' || evento.key === 'ArrowUp') {
      evento.preventDefault();
      this.abrir(evento.key === 'ArrowDown' ? 'primero' : 'ultimo');
    } else if (evento.key === 'Escape' && this.abierto()) {
      this.cerrar(true);
    }
  }

  protected teclaMenu(evento: KeyboardEvent): void {
    const items = this.items();
    const actual = items.indexOf(document.activeElement as HTMLElement);
    const mover = (i: number) => {
      evento.preventDefault();
      items[(i + items.length) % items.length]?.focus();
    };
    switch (evento.key) {
      case 'ArrowDown': return mover(actual + 1);
      case 'ArrowUp': return mover(actual - 1);
      case 'Home': return mover(0);
      case 'End': return mover(items.length - 1);
      case 'Escape':
        evento.preventDefault();
        return this.cerrar(true);
      case 'Tab':
        return this.cerrar();
    }
  }

  /** Primero se sale de la vista: si hay datos sin guardar y la persona decide quedarse, la sesión sigue. */
  protected async salir(): Promise<void> {
    this.cerrar();
    await this.router.navigateByUrl('/');
    if (this.router.url.split(/[?#]/)[0] === '/') this.auth.logout();
  }

  private abrir(foco: 'primero' | 'ultimo'): void {
    this.abierto.set(true);
    afterNextRender(
      () => {
        const items = this.items();
        (foco === 'primero' ? items[0] : items.at(-1))?.focus();
      },
      { injector: this.injector },
    );
  }

  private items(): HTMLElement[] {
    return Array.from(this.menu()?.nativeElement.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []);
  }
}
