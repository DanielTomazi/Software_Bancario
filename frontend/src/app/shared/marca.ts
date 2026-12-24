import { Component } from '@angular/core';

@Component({
  selector: 'app-marca',
  template: `
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <circle cx="16" cy="11" r="7" /><circle cx="11.5" cy="19" r="7" /><circle cx="20.5" cy="19" r="7" />
    </svg>
    <span>Lastro</span>
  `,
  styles: `
    :host { display: inline-flex; align-items: center; gap: 0.55rem; font-weight: 720; font-stretch: 118%; font-size: 1.3rem; letter-spacing: -0.02em; }
    svg { width: 1.6em; fill: none; stroke: var(--realce); stroke-width: 2.4; }
  `,
})
export class Marca {}
