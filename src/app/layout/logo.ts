import { Component } from '@angular/core';

/** Marca de FindIt: una lupa cuyo lente es un pin de ubicación. */
@Component({
  selector: 'app-logo',
  template: `
    <svg viewBox="0 0 32 32" width="32" height="32" aria-hidden="true" focusable="false">
      <rect width="32" height="32" rx="10" fill="var(--fi-bosque)" />
      <circle cx="14.5" cy="14" r="6" fill="none" stroke="var(--fi-acento)" stroke-width="2.5" />
      <circle cx="14.5" cy="14" r="1.8" fill="var(--fi-acento)" />
      <path d="m19 18.5 4.5 5" stroke="var(--fi-acento)" stroke-width="2.5" stroke-linecap="round" />
    </svg>
    <span>FindIt</span>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 0.625rem; font-size: 1.1875rem; font-weight: 550; letter-spacing: -0.02em; }
  `,
})
export class Logo {}
