import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/services/auth.service';
import { minRecortado, PATRON_TELEFONO, sinSoloEspacios } from '../../core/utils/validators';
import { FieldError } from '../../shared/components/field-error/field-error';
import { Icon } from '../../shared/components/icon/icon';
import { inyectarEjecutor } from '../../shared/utils/ejecutar';

@Component({
  selector: 'app-perfil',
  imports: [ReactiveFormsModule, FieldError, Icon],
  template: `
    @let c = form.controls;
    <form class="panel" [formGroup]="form" (ngSubmit)="guardar()" novalidate>
      <div class="campo">
        <label for="correo">Correo institucional</label>
        <input id="correo" class="control" [value]="correo" readonly aria-describedby="correo-ayuda" />
        <span class="ayuda" id="correo-ayuda">No se puede cambiar.</span>
      </div>
      <div class="campo">
        <label for="nombre">Nombre y apellido</label>
        <input id="nombre" class="control" formControlName="nombre" autocomplete="name" [attr.aria-invalid]="c.nombre.touched && c.nombre.invalid" aria-describedby="nombre-error" />
        <app-field-error id="nombre-error" [errores]="c.nombre.errors" [visible]="c.nombre.touched" />
      </div>
      <div class="campo">
        <label for="telefono">Teléfono <span class="ayuda">(opcional)</span></label>
        <input id="telefono" class="control" type="tel" inputmode="numeric" formControlName="telefono" autocomplete="tel-national" [attr.aria-invalid]="c.telefono.touched && c.telefono.invalid" aria-describedby="telefono-ayuda telefono-error" />
        <span class="ayuda candado" id="telefono-ayuda"><app-icon nombre="candado" [tam]="16" /> 10 dígitos. Solo lo ve la otra parte cuando un reclamo es aceptado.</span>
        <app-field-error id="telefono-error" [errores]="c.telefono.errors" [visible]="c.telefono.touched" />
      </div>
      <button class="btn btn--bosque btn--grande" type="submit">Guardar <span class="btn__flecha"><app-icon nombre="derecha" /></span></button>
    </form>
  `,
  styles: `
    form { display: grid; gap: 1.25rem; justify-items: start; }
    .campo { width: 100%; max-width: 32rem; }
    .candado { display: flex; gap: 0.375rem; }
    input[readonly] { background: var(--fi-superficie-2); }
  `,
})
export class Perfil {
  private readonly auth = inject(AuthService);
  private readonly ejecutar = inyectarEjecutor();

  protected readonly correo = this.auth.usuarioActual()?.correo ?? '';
  protected readonly form = inject(FormBuilder).nonNullable.group({
    nombre: [
      this.auth.usuarioActual()?.nombre ?? '',
      [Validators.required, sinSoloEspacios, minRecortado(3), Validators.maxLength(60)],
    ],
    telefono: [this.auth.usuarioActual()?.telefono ?? '', Validators.pattern(PATRON_TELEFONO)],
  });

  protected guardar(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      document.getElementById(this.form.controls.nombre.invalid ? 'nombre' : 'telefono')?.focus();
      return;
    }
    const { nombre, telefono } = this.form.getRawValue();
    this.ejecutar(() => this.auth.actualizarPerfil(nombre, telefono), 'Perfil actualizado.');
  }
}
