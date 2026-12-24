import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { contraparte, ehEntrada } from '../core/analise';
import { DialogosService } from '../core/dialogos.service';
import { NOME_TRANSACAO, Transacao } from '../core/modelos';
import { Icone } from './icone';
import { Valor } from './valor';

@Component({
  selector: 'app-linha-transacao',
  imports: [DatePipe, Icone, Valor],
  template: `
    <button type="button" (click)="dialogos.comprovante.set(transacao())">
      <span class="simbolo" [class.entrada]="entrada()" [class.falha]="!transacao().sucesso">
        <app-icone [nome]="!transacao().sucesso ? 'fechar' : entrada() ? 'entrada' : 'saida'" />
      </span>
      <span class="texto">
        <strong>{{ nome() }}</strong>
        <span>{{ tipo() }}{{ transacao().descricao ? ', ' + transacao().descricao : '' }}</span>
      </span>
      <span class="lado">
        <strong class="num" [class.entrada]="entrada() && transacao().sucesso" [class.riscado]="!transacao().sucesso">
          <app-valor [valor]="transacao().valor" [sinal]="entrada() ? '+ ' : '- '" />
        </strong>
        <span>{{ transacao().sucesso ? (transacao().dataTransacao | date: (comData() ? 'dd/MM HH:mm' : 'HH:mm')) : 'Recusada' }}</span>
      </span>
    </button>
  `,
  styles: `
    :host { display: block; }
    button { display: flex; align-items: center; gap: 0.85rem; width: 100%; height: 68px; padding: 0 0.6rem; border: 0; border-radius: 12px; background: none; text-align: left; }
    button:hover { background: var(--superficie-2); }
    button:focus-visible { outline-offset: -2px; }
    .simbolo { display: grid; flex: none; place-items: center; width: 40px; height: 40px; border-radius: 12px; background: var(--superficie-2); color: var(--tinta-2); }
    .simbolo.entrada { background: var(--primaria-suave); color: var(--primaria); }
    .simbolo.falha { background: var(--negativo-suave); color: var(--negativo); }
    .texto, .lado { display: grid; }
    .texto { flex: 1; min-width: 0; }
    .texto > * { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .texto span, .lado > span { color: var(--tinta-2); font-size: 0.875rem; }
    strong { font-weight: 600; }
    .lado { justify-items: end; }
    .lado .entrada { color: var(--positivo); }
    .riscado { color: var(--tinta-2); text-decoration: line-through; }
  `,
})
export class LinhaTransacao {
  readonly transacao = input.required<Transacao>();
  readonly conta = input.required<string>();
  readonly comData = input(false);

  protected readonly dialogos = inject(DialogosService);
  protected readonly entrada = computed(() => ehEntrada(this.transacao(), this.conta()));
  protected readonly nome = computed(() => contraparte(this.transacao(), this.conta()));
  protected readonly tipo = computed(() => NOME_TRANSACAO[this.transacao().tipoTransacao]);
}
