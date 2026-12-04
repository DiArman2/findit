import { Component, ElementRef, signal, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { minRecortado, sinSoloEspacios } from '../../../core/utils/validators';
import { FieldError } from '../field-error/field-error';

export interface OpcionesConfirmacion {
  titulo: string;
  texto?: string;
  confirmar?: string;
  cancelar?: string;
  peligro?: boolean;
  /** Si se indica, se pide un texto (motivo, decisión…). */
  motivo?: { etiqueta: string; minimo?: number; opcional?: boolean };
}

let instancias = 0;

/**
 * Diálogo de confirmación sobre <dialog> nativo (atrapa el foco y cierra con Escape).
 * abrir() devuelve el motivo escrito (o '') al confirmar y null al cancelar.
 */
@Component({
  selector: 'app-confirm-dialog',
  imports: [ReactiveFormsModule, FieldError],
  template: `
    <dialog #dialogo [attr.aria-labelledby]="id + '-titulo'" [attr.aria-describedby]="op().texto ? id + '-texto' : null" (close)="alCerrar()">
      <form (submit)="$event.preventDefault(); confirmar()" novalidate>
        <h2 [id]="id + '-titulo'">{{ op().titulo }}</h2>
        @if (op().texto) {
          <p [id]="id + '-texto'">{{ op().texto }}</p>
        }
        @if (op().motivo; as m) {
          <div class="campo">
            <label [for]="id + '-motivo'">{{ m.etiqueta }} @if (m.opcional) { <span class="ayuda">(opcional)</span> }</label>
            <textarea [id]="id + '-motivo'" class="control" [formControl]="motivo" [attr.aria-invalid]="motivo.touched && motivo.invalid" [attr.aria-describedby]="id + '-error'"></textarea>
            <app-field-error [id]="id + '-error'" [errores]="motivo.errors" [visible]="motivo.touched" />
          </div>
        }
        <div class="acciones">
          <button class="btn" type="button" (click)="dialogo.close()">{{ op().cancelar ?? 'Cancelar' }}</button>
          <button class="btn" type="submit" [class.btn--peligro]="op().peligro" [class.btn--bosque]="!op().peligro">{{ op().confirmar ?? 'Confirmar' }}</button>
        </div>
      </form>
    </dialog>
  `,
  styles: `
    dialog {
      width: min(30rem, calc(100vw - 2rem));
      padding: clamp(1.25rem, 4vw, 2rem);
      border: 0;
      border-radius: var(--fi-radio);
      background: var(--fi-superficie);
      color: var(--fi-texto);
      box-shadow: var(--fi-sombra);
    }
    dialog::backdrop { background: rgb(20 26 22 / 45%); }
    form { display: grid; gap: 1rem; }
    h2 { font-size: 1.5rem; }
    p { color: var(--fi-suave); }
    .acciones { justify-content: flex-end; margin-top: 0.5rem; }
  `,
})
export class ConfirmDialog {
  private readonly ref = viewChild.required<ElementRef<HTMLDialogElement>>('dialogo');
  private resolver?: (r: string | null) => void;
  private resultado: string | null = null;

  /** Una vista puede tener más de un diálogo: los ids no deben repetirse. */
  protected readonly id = `dialogo-${++instancias}`;
  protected readonly op = signal<OpcionesConfirmacion>({ titulo: '' });
  protected readonly motivo = new FormControl('', { nonNullable: true });

  abrir(opciones: OpcionesConfirmacion): Promise<string | null> {
    this.resolver?.(null);
    this.resultado = null;
    this.op.set(opciones);
    const m = opciones.motivo;
    this.motivo.setValidators(
      m ? [...(m.opcional ? [] : [Validators.required, sinSoloEspacios, minRecortado(m.minimo ?? 1)]), Validators.maxLength(300)] : [],
    );
    this.motivo.reset('');
    const dialogo = this.ref().nativeElement;
    if (!dialogo.open) dialogo.showModal();
    return new Promise((resolve) => (this.resolver = resolve));
  }

  protected confirmar(): void {
    if (this.motivo.invalid) {
      this.motivo.markAsTouched();
      this.ref().nativeElement.querySelector('textarea')?.focus();
      return;
    }
    this.resultado = this.motivo.value.trim();
    this.ref().nativeElement.close();
  }

  protected alCerrar(): void {
    this.resolver?.(this.resultado);
    this.resolver = undefined;
  }
}
