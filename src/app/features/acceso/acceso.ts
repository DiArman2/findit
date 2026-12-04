import { Component, computed, ElementRef, inject, input, signal } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, ResultadoAuth } from '../../core/services/auth.service';
import { ToastService } from '../../core/services/toast.service';
import {
  camposIguales,
  claveSegura,
  correoInstitucional,
  PATRON_TELEFONO,
  sinSoloEspacios,
} from '../../core/utils/validators';
import { FieldError } from '../../shared/components/field-error/field-error';
import { Icon } from '../../shared/components/icon/icon';

/** Inicio de sesión y registro en una sola pantalla (RF12). */
@Component({
  selector: 'app-acceso',
  imports: [ReactiveFormsModule, RouterLink, Icon, FieldError],
  templateUrl: './acceso.html',
  styleUrl: './acceso.scss',
})
export class Acceso {
  private readonly fb = inject(FormBuilder).nonNullable;
  private readonly router = inject(Router);
  private readonly toasts = inject(ToastService);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  protected readonly auth = inject(AuthService);

  /** Viene de data en la ruta: /login o /registro. */
  readonly modo = input<'login' | 'registro'>('login');
  /** Ruta a la que se vuelve tras entrar (la ponen los guards). */
  readonly volver = input<string>();

  protected readonly esRegistro = computed(() => this.modo() === 'registro');
  protected readonly error = signal('');
  protected readonly verClave = signal(false);

  protected readonly formLogin = this.fb.group({
    correo: ['', [Validators.required, correoInstitucional]],
    clave: ['', Validators.required],
  });

  protected readonly formRegistro = this.fb.group(
    {
      nombre: ['', [Validators.required, sinSoloEspacios, Validators.minLength(3), Validators.maxLength(60)]],
      correo: ['', [Validators.required, correoInstitucional]],
      telefono: ['', Validators.pattern(PATRON_TELEFONO)],
      clave: ['', [Validators.required, claveSegura]],
      confirmar: ['', Validators.required],
    },
    { validators: camposIguales('clave', 'confirmar') },
  );

  protected entrar(): void {
    if (!this.validar(this.formLogin)) return;
    const { correo, clave } = this.formLogin.getRawValue();
    this.terminar(this.auth.login(correo, clave));
  }

  protected registrar(): void {
    if (!this.validar(this.formRegistro)) return;
    const { nombre, correo, clave, telefono } = this.formRegistro.getRawValue();
    this.terminar(this.auth.registrar(nombre, correo, clave, telefono));
  }

  protected usarCuenta(correo: string): void {
    this.error.set('');
    this.formLogin.setValue({ correo, clave: this.auth.claveDemo });
    this.enfocar('button[type=submit]');
  }

  private validar(form: FormGroup): boolean {
    this.error.set('');
    if (form.valid) return true;
    form.markAllAsTouched();
    // Primer campo con error, incluido el de confirmación (su error es del grupo)
    const nombre =
      Object.keys(form.controls).find((k) => form.controls[k].invalid) ?? 'confirmar';
    this.enfocar(`#${nombre}`);
    return false;
  }

  private terminar(r: ResultadoAuth): void {
    if (!r.ok) {
      this.error.set(r.error);
      return;
    }
    this.toasts.mostrar(`Hola, ${r.usuario.nombre}.`);
    const destino = this.volver();
    // Solo rutas internas
    const interna = destino?.startsWith('/') && !destino.startsWith('//');
    void this.router.navigateByUrl(interna ? destino! : r.usuario.rol === 'admin' ? '/admin' : '/');
  }

  private enfocar(selector: string): void {
    this.host.nativeElement.querySelector<HTMLElement>(selector)?.focus();
  }
}
