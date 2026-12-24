import { Component, inject } from '@angular/core';
import { AvisosService } from '../core/avisos.service';
import { Icone } from './icone';

@Component({
  selector: 'app-avisos',
  imports: [Icone],
  template: `
    <div role="status" aria-live="polite">
      @for (a of avisos.lista(); track a.id) {
        <p [class]="a.tipo" animate.enter="surgindo" animate.leave="saindo">
          <app-icone [nome]="a.tipo === 'erro' ? 'alerta' : a.tipo === 'entrada' ? 'entrada' : 'certo'" />
          <span>{{ a.texto }}</span>
          <button type="button" aria-label="Fechar aviso" (click)="avisos.fechar(a.id)"><app-icone nome="fechar" /></button>
        </p>
      }
    </div>
  `,
  styles: `
    :host { position: fixed; z-index: 60; right: 1.25rem; bottom: 1.25rem; left: auto; }
    div { display: grid; gap: 0.6rem; justify-items: end; }
    p { display: flex; align-items: center; gap: 0.7rem; max-width: 380px; padding: 0.7rem 0.5rem 0.7rem 1rem; border-radius: 12px; background: var(--tinta); color: var(--superficie); font-weight: 550; }
    p > app-icone { color: var(--realce); }
    :host-context([data-tema='escuro']) p > app-icone { color: #7a4f00; }
    button { display: grid; place-items: center; width: 40px; height: 40px; border: 0; border-radius: 8px; background: none; color: inherit; }
    .surgindo { animation: aviso-entra 0.35s var(--mola); }
    .saindo { animation: aviso-sai 0.2s ease-in forwards; }
    @keyframes aviso-entra { from { opacity: 0; transform: translateY(20px); } }
    @keyframes aviso-sai { to { opacity: 0; transform: translateX(24px); } }
    @media (max-width: 860px) {
      :host { right: 1rem; bottom: calc(84px + env(safe-area-inset-bottom)); left: 1rem; }
      div { justify-items: stretch; }
      p { max-width: none; }
      p span { flex: 1; }
    }
  `,
})
export class Avisos {
  protected readonly avisos = inject(AvisosService);
}
