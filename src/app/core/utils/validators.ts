// Validadores personalizados para los formularios reactivos.
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

export function hoyISO(): string {
  const d = new Date();
  const off = d.getTimezoneOffset() * 60_000;
  return new Date(d.getTime() - off).toISOString().slice(0, 10);
}

/** La fecha no puede ser posterior a hoy. */
export const fechaNoFutura: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = control.value as string;
  if (!valor) return null;
  return valor > hoyISO() ? { fechaFutura: true } : null;
};

/** El texto no puede estar formado solo por espacios. */
export const sinSoloEspacios: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = control.value;
  if (typeof valor !== 'string' || valor.length === 0) return null;
  return valor.trim().length === 0 ? { soloEspacios: true } : null;
};

/** Correo institucional de la ESPE (la app es para la comunidad universitaria). */
export const correoInstitucional: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = (control.value as string)?.trim().toLowerCase();
  if (!valor) return null;
  return /^[a-z0-9._%+-]+@espe\.edu\.ec$/.test(valor) ? null : { correoInstitucional: true };
};

/** Teléfono celular de Ecuador: 10 dígitos que empiezan en 0. */
export const PATRON_TELEFONO = /^0\d{9}$/;

/** Contraseña con al menos 8 caracteres, una letra y un número. */
export const claveSegura: ValidatorFn = (control: AbstractControl): ValidationErrors | null => {
  const valor = control.value as string;
  if (!valor) return null;
  return valor.length >= 8 && /[A-Za-zÑñ]/.test(valor) && /\d/.test(valor) ? null : { claveDebil: true };
};

/** Validador de grupo: dos campos deben ser iguales (ej. clave y confirmación). */
export function camposIguales(a: string, b: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const va = grupo.get(a)?.value;
    const vb = grupo.get(b)?.value;
    return va && vb && va !== vb ? { noCoinciden: true } : null;
  };
}

/** Validador de grupo: el rango de fechas debe ser válido (desde <= hasta). */
export function rangoFechas(desde: string, hasta: string): ValidatorFn {
  return (grupo: AbstractControl): ValidationErrors | null => {
    const d = grupo.get(desde)?.value;
    const h = grupo.get(hasta)?.value;
    return d && h && d > h ? { rangoInvalido: true } : null;
  };
}

/** Mensajes de error en español para cualquier control. */
export function mensajeError(errores: ValidationErrors | null | undefined): string | null {
  if (!errores) return null;
  if (errores['required']) return 'Este campo es obligatorio.';
  if (errores['email']) return 'Ingresa un correo válido.';
  if (errores['minlength']) return `Debe tener al menos ${errores['minlength'].requiredLength} caracteres.`;
  if (errores['maxlength']) return `No puede superar ${errores['maxlength'].requiredLength} caracteres.`;
  if (errores['fechaFutura']) return 'La fecha no puede ser posterior a hoy.';
  if (errores['soloEspacios']) return 'El texto no puede estar vacío.';
  if (errores['correoInstitucional']) return 'Usa tu correo institucional (@espe.edu.ec).';
  if (errores['claveDebil']) return 'Mínimo 8 caracteres, con al menos una letra y un número.';
  if (errores['noCoinciden']) return 'Las contraseñas no coinciden.';
  if (errores['pattern']) return 'El formato no es válido.';
  if (errores['archivoGrande']) return 'La imagen no debe superar 1 MB.';
  if (errores['archivoTipo']) return 'El archivo debe ser una imagen (JPG, PNG o WebP).';
  return 'Valor no válido.';
}

/** Longitud mínima sin contar espacios al inicio y al final (igual que validan los servicios). */
export function minRecortado(minimo: number): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const valor = control.value;
    if (typeof valor !== 'string' || valor.length === 0) return null;
    const largo = valor.trim().length;
    return largo < minimo ? { minlength: { requiredLength: minimo, actualLength: largo } } : null;
  };
}
