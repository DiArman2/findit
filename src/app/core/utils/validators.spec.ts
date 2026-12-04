import { FormControl, FormGroup } from '@angular/forms';
import { camposIguales, claveSegura, correoInstitucional, fechaNoFutura, mensajeError, rangoFechas, sinSoloEspacios } from './validators';

describe('Validadores personalizados', () => {
  it('fechaNoFutura rechaza fechas posteriores a hoy', () => {
    expect(fechaNoFutura(new FormControl('2999-01-01'))).toEqual({ fechaFutura: true });
    expect(fechaNoFutura(new FormControl('2020-01-01'))).toBeNull();
    expect(fechaNoFutura(new FormControl(''))).toBeNull();
  });

  it('sinSoloEspacios rechaza textos en blanco', () => {
    expect(sinSoloEspacios(new FormControl('   '))).toEqual({ soloEspacios: true });
    expect(sinSoloEspacios(new FormControl(' hola '))).toBeNull();
  });

  it('camposIguales detecta contraseñas distintas', () => {
    const g = new FormGroup(
      { clave: new FormControl('123456'), confirmar: new FormControl('654321') },
      { validators: camposIguales('clave', 'confirmar') },
    );
    expect(g.hasError('noCoinciden')).toBe(true);
    g.controls.confirmar.setValue('123456');
    expect(g.valid).toBe(true);
  });

  it('rangoFechas exige desde <= hasta', () => {
    const g = new FormGroup(
      { desde: new FormControl('2026-11-20'), hasta: new FormControl('2026-11-10') },
      { validators: rangoFechas('desde', 'hasta') },
    );
    expect(g.hasError('rangoInvalido')).toBe(true);
  });

  it('correoInstitucional solo acepta @espe.edu.ec', () => {
    expect(correoInstitucional(new FormControl('ana.perez@espe.edu.ec'))).toBeNull();
    expect(correoInstitucional(new FormControl('ana@gmail.com'))).toEqual({ correoInstitucional: true });
  });

  it('claveSegura exige 8 caracteres con letra y número', () => {
    expect(claveSegura(new FormControl('abc12345'))).toBeNull();
    expect(claveSegura(new FormControl('abcdefgh'))).toEqual({ claveDebil: true });
    expect(claveSegura(new FormControl('a1'))).toEqual({ claveDebil: true });
  });

  it('genera mensajes de error en español', () => {
    expect(mensajeError({ required: true })).toBe('Este campo es obligatorio.');
    expect(mensajeError({ minlength: { requiredLength: 5, actualLength: 2 } })).toBe('Debe tener al menos 5 caracteres.');
    expect(mensajeError(null)).toBeNull();
  });
});
