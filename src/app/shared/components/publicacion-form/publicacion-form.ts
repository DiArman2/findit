import { DatePipe } from '@angular/common';
import { Component, computed, ElementRef, inject, input, OnInit, output, signal, viewChild, ViewEncapsulation } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { NuevaPublicacion, Publicacion, TipoPublicacion } from '../../../core/models/models';
import { CatalogosService } from '../../../core/services/catalogos.service';
import { fechaNoFutura, hoyISO, minRecortado, sinSoloEspacios } from '../../../core/utils/validators';
import { comprimirImagen } from '../../utils/imagen';
import { FieldError } from '../field-error/field-error';
import { Icon } from '../icon/icon';
import { StatusBadge } from '../status-badge/status-badge';

const PASOS = ['Qué pasó', 'Detalles', 'Revisar'] as const;

/**
 * Asistente de 3 pasos para crear o editar una publicación.
 * Valida cada paso y emite los datos; quien lo usa llama al servicio.
 * Shadow DOM: estilos aislados (RNF03).
 */
@Component({
  selector: 'app-publicacion-form',
  encapsulation: ViewEncapsulation.ShadowDom,
  imports: [ReactiveFormsModule, DatePipe, Icon, FieldError, StatusBadge],
  templateUrl: './publicacion-form.html',
  styleUrl: './publicacion-form.scss',
})
export class PublicacionForm implements OnInit {
  protected readonly catalogos = inject(CatalogosService);
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly titulo = viewChild.required<ElementRef<HTMLElement>>('tituloPaso');

  /** Publicación que se edita; sin ella se crea una nueva. */
  readonly inicial = input<Publicacion>();
  readonly tipoInicial = input<TipoPublicacion>();
  /** Error devuelto por el servicio al guardar. */
  readonly error = input('');
  readonly guardar = output<NuevaPublicacion>();
  readonly cancelar = output<void>();

  protected readonly pasos = PASOS;
  protected readonly paso = signal(0);
  protected readonly editando = computed(() => !!this.inicial());
  protected readonly hoy = hoyISO();
  protected readonly imagen = signal('');
  protected readonly errorImagen = signal('');
  protected readonly procesando = signal(false);
  protected readonly sugerenciasResguardo = [
    'Lo tengo conmigo',
    'Lo dejé en Seguridad',
    'Lo dejé en la secretaría de la carrera',
    'Lo dejé en la biblioteca',
  ];

  protected readonly form = this.fb.group({
    // Paso 1
    que: this.fb.group({
      tipo: this.fb.control<TipoPublicacion | ''>('', Validators.required),
      categoriaId: this.fb.control<number | null>(null, Validators.required),
      lugarId: this.fb.control<number | null>(null, Validators.required),
      fechaEvento: ['', [Validators.required, fechaNoFutura]],
    }),
    // Paso 2
    detalles: this.fb.group({
      titulo: ['', [Validators.required, sinSoloEspacios, minRecortado(5), Validators.maxLength(80)]],
      descripcion: ['', [Validators.required, sinSoloEspacios, minRecortado(15), Validators.maxLength(500)]],
      textoAlt: ['', [Validators.required, sinSoloEspacios, Validators.maxLength(150)]],
      // Solo hallazgos: el grupo se desactiva en los reportes de pérdida
      hallazgo: this.fb.group({
        lugarResguardo: ['', [Validators.required, sinSoloEspacios, Validators.maxLength(100)]],
        preguntaVerificacion: ['', [Validators.required, sinSoloEspacios, minRecortado(5), Validators.maxLength(150)]],
        respuestaVerificacion: ['', [Validators.required, sinSoloEspacios, minRecortado(2), Validators.maxLength(150)]],
      }),
    }),
  });

  protected readonly que = this.form.controls.que.controls;
  protected readonly det = this.form.controls.detalles.controls;
  protected readonly hal = this.det.hallazgo.controls;

  constructor() {
    this.det.textoAlt.disable();
    this.det.hallazgo.disable();
    this.que.tipo.valueChanges.pipe(takeUntilDestroyed()).subscribe((t) => {
      if (t === 'encontrado') this.det.hallazgo.enable();
      else this.det.hallazgo.disable();
    });
  }

  ngOnInit(): void {
    const p = this.inicial();
    if (!p) {
      this.que.tipo.setValue(this.tipoInicial() ?? '');
      return;
    }
    this.form.patchValue({
      que: { tipo: p.tipo, categoriaId: p.categoriaId, lugarId: p.lugarId, fechaEvento: p.fechaEvento },
      detalles: {
        titulo: p.titulo,
        descripcion: p.descripcion,
        textoAlt: p.textoAlt ?? '',
        hallazgo: {
          lugarResguardo: p.lugarResguardo ?? '',
          preguntaVerificacion: p.preguntaVerificacion ?? '',
          respuestaVerificacion: p.respuestaVerificacion ?? '',
        },
      },
    });
    this.fijarImagen(p.imagen ?? '');
  }

  /** Hay datos escritos por la persona que se perderían al salir. */
  hayCambios(): boolean {
    return this.form.dirty || this.procesando();
  }

  protected quitarImagen(): void {
    this.fijarImagen('');
    this.form.markAsDirty();
  }

  protected malo(c: AbstractControl): boolean {
    return c.touched && c.invalid;
  }

  protected siguiente(): void {
    if (this.procesando()) return;
    if (this.paso() === 2) {
      this.guardar.emit(this.datos());
      return;
    }
    const grupo = this.paso() === 0 ? this.form.controls.que : this.form.controls.detalles;
    if (grupo.invalid) {
      grupo.markAllAsTouched();
      const malo = this.primerInvalido(grupo);
      const raiz = this.host.nativeElement.shadowRoot;
      raiz?.querySelector<HTMLElement>(`#${malo}, [data-campo="${malo}"]`)?.focus();
      return;
    }
    this.irA(this.paso() + 1);
  }

  protected irA(paso: number): void {
    this.paso.set(paso);
    this.titulo().nativeElement.focus();
  }

  protected async elegirImagen(evento: Event): Promise<void> {
    const entrada = evento.target as HTMLInputElement;
    const archivo = entrada.files?.[0];
    entrada.value = ''; // permite volver a elegir el mismo archivo
    if (!archivo) return;
    this.errorImagen.set('');
    this.procesando.set(true);
    try {
      this.fijarImagen(await comprimirImagen(archivo));
      this.form.markAsDirty();
    } catch {
      this.errorImagen.set('El archivo debe ser una imagen (JPG, PNG o WebP).');
    } finally {
      this.procesando.set(false);
    }
  }

  protected fijarImagen(src: string): void {
    this.imagen.set(src);
    if (src) {
      this.det.textoAlt.enable();
    } else {
      this.det.textoAlt.reset('');
      this.det.textoAlt.disable();
    }
  }

  private primerInvalido(grupo: { controls: Record<string, AbstractControl> }): string {
    for (const [nombre, c] of Object.entries(grupo.controls)) {
      if (!c.invalid) continue;
      const hijos = (c as unknown as { controls?: Record<string, AbstractControl> }).controls;
      return hijos ? this.primerInvalido({ controls: hijos }) : nombre;
    }
    return '';
  }

  private datos(): NuevaPublicacion {
    const { que, detalles } = this.form.getRawValue();
    const { hallazgo, textoAlt, titulo, descripcion } = detalles;
    return {
      tipo: que.tipo as TipoPublicacion,
      categoriaId: que.categoriaId!,
      lugarId: que.lugarId!,
      fechaEvento: que.fechaEvento,
      titulo,
      descripcion,
      imagen: this.imagen() || undefined,
      textoAlt: this.imagen() ? textoAlt.trim() : undefined,
      ...(que.tipo === 'encontrado' ? hallazgo : {}),
    };
  }
}
