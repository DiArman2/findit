import { Component, computed, input } from '@angular/core';

/** Trazos propios en una cuadrícula de 24×24. Cada ícono es una lista de atributos "d". */
const TRAZOS = {
  izquierda: ['M19 12H5', 'm11 6-6 6 6 6'],
  derecha: ['M5 12h14', 'm13 6 6 6-6 6'],
  abajo: ['m6 9 6 6 6-6'],
  buscar: ['M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z', 'm16 16 4.5 4.5'],
  filtro: ['M4 7h16', 'M7 12h10', 'M10 17h4'],
  mas: ['M12 5v14', 'M5 12h14'],
  inicio: ['M4 11 12 4l8 7', 'M6 9.5V20h12V9.5', 'M10 20v-5h4v5'],
  usuario: ['M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8z', 'M4.5 20.5c1-4 4-5.5 7.5-5.5s6.5 1.5 7.5 5.5'],
  campana: ['M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z', 'M10 21h4'],
  escudo: ['M12 3 5 6v5.5c0 4.5 3 7.7 7 9.5 4-1.8 7-5 7-9.5V6z', 'm9 12 2.2 2.2L15.2 10'],
  entrar: ['M13 4h6v16h-6', 'M4 12h11', 'm11 8 4 4-4 4'],
  salir: ['M11 4H5v16h6', 'M10 12h10', 'm16 8 4 4-4 4'],
  cerrar: ['m6 6 12 12', 'M18 6 6 18'],
  check: ['m5 12.5 4.5 4.5L19 7.5'],
  alerta: ['M12 4 2.8 20h18.4z', 'M12 10v4.5', 'M12 17.2v.1'],
  info: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M12 11v5.5', 'M12 7.7v.1'],
  lugar: ['M12 21c4.5-5 7-8.2 7-11.5a7 7 0 0 0-14 0C5 12.8 7.5 16 12 21z', 'M12 7a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z'],
  editar: ['M4 20h4L19.5 8.5l-4-4L4 16z', 'm13 7 4 4'],
  basura: ['M5 7h14', 'M9 7V4h6v3', 'm6.5 7 1 13h9l1-13', 'M10.5 11v5.5', 'M13.5 11v5.5'],
  archivar: ['M3.5 5h17v4h-17z', 'M5 9v11h14V9', 'M10 13h4'],
  reactivar: ['M4.5 12a7.5 7.5 0 1 0 2.3-5.4', 'M4 4v4.5h4.5'],
  candado: ['M5.5 11h13v9.5h-13z', 'M8 11V8a4 4 0 0 1 8 0v3'],
  correo: ['M3.5 6h17v12.5h-17z', 'm4 7 8 6.5L20 7'],
  telefono: ['M5 4h4l1.5 5L8 10.5a12 12 0 0 0 5.5 5.5l1.5-2.5 5 1.5v4C11.5 20 4 12.5 5 4z'],
  imagen: ['M4 5h16v14H4z', 'm4 16.5 5-5 4 4 2.5-2.5 4.5 4.5', 'M15 8.5v.1'],
  ojo: ['M2.5 12C5 7.5 8.3 5.5 12 5.5s7 2 9.5 6.5c-2.5 4.5-5.8 6.5-9.5 6.5S5 16.5 2.5 12z', 'M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'],
  pregunta: ['M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z', 'M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.4-1 .9-1 1.7', 'M12 16.7v.1'],
  bandera: ['M6 21V4', 'M6 4.5h12l-2.5 4 2.5 4H6'],
  entrega: ['M4 8.5 12 4l8 4.5v7L12 20l-8-4.5z', 'm4 8.5 8 4.5 8-4.5', 'M12 13v7'],
  coincidencia: ['M9 6a6 6 0 1 0 0 12A6 6 0 0 0 9 6z', 'M15 6a6 6 0 1 1 0 12 6 6 0 0 1 0-12z'],
  // Categorías (ver Categoria.icono)
  documento: ['M3.5 6h17v12.5h-17z', 'M8 9.5a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.4z', 'M5.7 16c.6-1.5 4-1.5 4.6 0', 'M13.5 10.5H18', 'M13.5 14H17'],
  electronico: ['M5 5h14v10.5H5z', 'M2.5 19h19'],
  ropa: ['M9 4 3.5 7l2 4.5L8 10.5V20h8v-9.5l2.5 1 2-4.5L15 4c-1 2.5-5 2.5-6 0z'],
  llave: ['M8 11a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z', 'm11.2 12.3 8.3-8.3', 'm16 7.5 3 3'],
  mochila: ['M6 10a6 6 0 0 1 12 0v10.5H6z', 'M10 4.5V2.8h4v1.7', 'M9 14h6v6.5H9z', 'M10 9.5h4'],
  libro: ['M12 6.5C10 5 7 4.5 3.5 4.5v14c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-14c-3.5 0-6.5.5-8.5 2z', 'M12 6.5v14'],
} as const;

export type NombreIcono = keyof typeof TRAZOS;

/**
 * Ícono SVG propio. Es decorativo salvo que reciba una etiqueta.
 * Acepta cualquier texto porque Categoria.icono es un string del catálogo.
 */
@Component({
  selector: 'app-icon',
  template: `
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      focusable="false"
      [attr.width]="tam()"
      [attr.height]="tam()"
      [attr.role]="etiqueta() ? 'img' : null"
      [attr.aria-label]="etiqueta() || null"
      [attr.aria-hidden]="etiqueta() ? null : 'true'"
    >
      @for (d of trazos(); track $index) {
        <path [attr.d]="d" />
      }
    </svg>
  `,
  styles: `
    :host { display: inline-flex; flex: none; }
    svg { display: block; }
  `,
})
export class Icon {
  readonly nombre = input.required<NombreIcono | (string & {})>();
  readonly tam = input(20);
  readonly etiqueta = input('');

  protected readonly trazos = computed<readonly string[]>(
    () => TRAZOS[this.nombre() as NombreIcono] ?? TRAZOS.info,
  );
}
