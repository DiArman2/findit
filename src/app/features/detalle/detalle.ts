import { DatePipe, Location } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { ContactosService } from '../../core/services/contactos.service';
import { CasosService } from '../../core/services/casos.service';
import { CatalogosService } from '../../core/services/catalogos.service';
import { PublicacionesService } from '../../core/services/publicaciones.service';
import { ToastService } from '../../core/services/toast.service';
import { minRecortado, sinSoloEspacios } from '../../core/utils/validators';
import { EmptyState } from '../../shared/components/empty-state/empty-state';
import { FieldError } from '../../shared/components/field-error/field-error';
import { Icon } from '../../shared/components/icon/icon';
import { MatchCard } from '../../shared/components/match-card/match-card';
import { StatusBadge } from '../../shared/components/status-badge/status-badge';
import { Comparacion } from './comparacion';

/** Ficha de un objeto, reclamo y coincidencias (RF07, RF08). */
@Component({
  selector: 'app-detalle',
  imports: [
    DatePipe,
    ReactiveFormsModule,
    RouterLink,
    Comparacion,
    EmptyState,
    FieldError,
    Icon,
    MatchCard,
    StatusBadge,
  ],
  templateUrl: './detalle.html',
  styleUrl: './detalle.scss',
})
export class Detalle {
  private readonly pubs = inject(PublicacionesService);
  private readonly contactos = inject(ContactosService);
  private readonly casos = inject(CasosService);
  private readonly toasts = inject(ToastService);
  private readonly router = inject(Router);
  private readonly location = inject(Location);
  protected readonly auth = inject(AuthService);
  protected readonly catalogos = inject(CatalogosService);

  readonly id = input.required<string>();
  /** ?con=<id>: coincidencia concreta con la que comparar. */
  readonly con = input<string>();

  protected readonly respuesta = new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, sinSoloEspacios, minRecortado(2), Validators.maxLength(300)],
  });
  protected readonly error = signal('');

  protected readonly esAutor = computed(() => {
    const p = this.publicacion();
    return !!p && this.pubs.esAutor(p);
  });
  protected readonly contactoActual = computed(() =>
    this.contactos
      .mios()
      .find(
        (c) =>
          c.publicacionId === Number(this.id()) &&
          (c.estado === 'pendiente' || c.estado === 'aceptado'),
      ),
  );
  protected readonly miReclamo = computed(() => this.casos.miReclamoSobre(Number(this.id())));
  private readonly publicacion = computed(() => this.pubs.obtener(Number(this.id())));
  /** Lo archivado solo lo ve su autor, la administración y quien ya lo reclamó. */
  protected readonly pub = computed(() => {
    const p = this.publicacion();
    const visible =
      p &&
      (p.estado === 'activa' ||
        p.estado === 'resuelta' ||
        this.esAutor() ||
        this.auth.esAdmin() ||
        (p.estado === 'archivada' && this.miReclamo()));
    return visible ? p : undefined;
  });

  /** En esta vista solo la ve quien encontró el objeto; la administración la consulta en Reportes. */
  protected readonly respuestaPrivada = computed(() =>
    this.esAutor() ? this.pubs.respuestaPrivada(Number(this.id())) : undefined,
  );
  protected readonly editable = computed(() => {
    const p = this.pub();
    return (
      !!p &&
      this.esAutor() &&
      p.estado !== 'resuelta' &&
      p.estado !== 'retirada' &&
      !this.casos.tieneActivos(p.id)
    );
  });

  private readonly todasCoincidencias = computed(() =>
    this.pub() ? this.pubs.coincidenciasDe(this.pub()!.id) : [],
  );
  /** Comparación con mi propia publicación: la pedida por URL o, si no, la de mayor puntaje. */
  protected readonly comparada = computed(() => {
    const lista = this.todasCoincidencias();
    const pedida = lista.find((v) => v.publicacion.id === Number(this.con()));
    if (this.esAutor()) return pedida;
    const mias = lista.filter((v) => this.pubs.esAutor(v.publicacion));
    return mias.find((v) => v === pedida) ?? mias[0];
  });
  /** El listado es para el autor: a los demás solo les sirve la comparación con lo suyo. */
  protected readonly coincidencias = computed(() =>
    this.esAutor() ? this.todasCoincidencias() : [],
  );

  constructor() {
    // Al pasar de un objeto a otro la vista se reutiliza: se limpia el formulario.
    effect(() => {
      this.id();
      this.respuesta.reset('');
      this.error.set('');
    });
  }

  protected contactar(): void {
    this.error.set('');
    if (this.respuesta.invalid) {
      this.respuesta.markAsTouched();
      return;
    }
    try {
      const contacto = this.contactos.iniciar(Number(this.id()), this.respuesta.value);
      this.respuesta.reset('');
      this.toasts.mostrar(
        'Solicitud enviada. Puedes seguirla en Mi espacio → Mensajes. Los datos de contacto se comparten cuando quien encontró el objeto verifica y acepta el reclamo.',
        'exito',
        9000,
      );
      void this.router.navigate(['/mi-espacio'], { queryParams: { tab: 'mensajes', contacto: contacto.id } });
    } catch (e) {
      this.error.set(e instanceof Error ? e.message : 'No se pudo enviar.');
    }
  }

  protected volver(): void {
    const { navigationId } = (this.location.getState() ?? {}) as { navigationId?: number };
    if (navigationId && navigationId > 1) this.location.back();
    else void this.router.navigateByUrl('/');
  }
}
