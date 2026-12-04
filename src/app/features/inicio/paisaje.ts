import { Component } from '@angular/core';

/** Ilustración propia del hero: cerros con bruma, el campus y un camino con un pin. Decorativa. */
@Component({
  selector: 'app-paisaje',
  template: `
    <svg viewBox="0 0 1200 360" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="p-lejos" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#a9c6dc" /><stop offset="1" stop-color="#dbe9ef" />
        </linearGradient>
        <linearGradient id="p-medio" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#7fa59a" /><stop offset="1" stop-color="#b5cfbd" />
        </linearGradient>
        <linearGradient id="p-cerca" x1="0" y1="0" x2="0" y2="1">
          <stop stop-color="#4c7c59" /><stop offset="1" stop-color="#1f3d2b" />
        </linearGradient>
        <linearGradient id="p-frente" x1="0" y1="0" x2="1" y2="1">
          <stop stop-color="#2b5239" /><stop offset="1" stop-color="#142a1d" />
        </linearGradient>
      </defs>
      <path fill="url(#p-lejos)" d="M0 150c90-50 160-60 250-25 80-50 190-70 290-15 90-40 170-55 270-10 110-45 260-55 390 10v250H0z" />
      <path fill="url(#p-medio)" d="M0 200c130-45 260-50 400-15 150-40 280-35 420 5 130-35 260-40 380-10v180H0z" />

      <!-- Edificios del campus -->
      <g fill="#f4f8f6">
        <path d="M620 188h110v62H620z" /><path d="M736 166h74v84h-74z" /><path d="M816 196h120v54H816z" />
      </g>
      <g fill="#c3d6d6">
        <path d="M620 184h110v6H620z" /><path d="M736 161h74v6h-74z" /><path d="M816 191h120v6H816z" />
      </g>
      <g stroke="#7fa0a5" stroke-width="7" stroke-dasharray="9 7" fill="none">
        <path d="M630 206h92M630 226h92M746 186h56M746 206h56M746 226h56M826 213h102M826 231h102" />
      </g>

      <path fill="url(#p-cerca)" d="M0 262c180-50 380-45 560-15 200 10 430-30 640 5v108H0z" />

      <!-- Árboles -->
      <g fill="#2b5239">
        @for (a of arboles; track a[0]) {
          <ellipse [attr.cx]="a[0]" [attr.cy]="a[1]" [attr.rx]="a[2] * 0.8" [attr.ry]="a[2]" />
        }
      </g>

      <path fill="url(#p-frente)" d="M0 318c240-55 520-45 760-15 160 18 300 10 440-18v75H0z" />
      <!-- Camino hacia el campus -->
      <path fill="#e3edd9" d="M520 360c20-40 130-52 190-66 46-11 52-24 34-42h13c24 20 18 38-28 52-52 16-94 26-104 56z" />
      <path fill="none" stroke="#1f3d2b" stroke-opacity=".35" stroke-width="2" stroke-dasharray="8 9" d="M572 360c18-34 98-46 148-60 46-13 52-30 33-46" />

      <!-- Pin: dentro de la zona visible también en móvil -->
      <g transform="translate(95 0)">
      <ellipse cx="300" cy="300" rx="26" ry="6" fill="#142a1d" opacity=".45" />
      <path fill="#c5ecac" d="M300 298c-30-38-44-56-44-80a44 44 0 0 1 88 0c0 24-14 42-44 80z" />
      <circle cx="300" cy="217" r="17" fill="none" stroke="#1f3d2b" stroke-width="6" />
      </g>
    </svg>
  `,
  styles: `
    :host { display: block; }
    svg { display: block; width: 100%; height: 100%; }
  `,
})
export class Paisaje {
  /** cx, cy, tamaño */
  protected readonly arboles = [
    [40, 246, 22], [82, 238, 28], [130, 242, 20], [172, 236, 25], [430, 240, 20], [470, 234, 27], [512, 242, 19],
    [575, 238, 24], [600, 246, 15], [960, 240, 22], [1000, 234, 28], [1046, 240, 21], [1092, 236, 26], [1140, 238, 20], [1180, 232, 28],
  ] as const;
}
