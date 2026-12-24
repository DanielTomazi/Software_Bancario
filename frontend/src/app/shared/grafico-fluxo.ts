import { DatePipe } from '@angular/common';
import { Component, computed, inject, input, signal } from '@angular/core';
import { FluxoMes, divisoesDoEixo } from '../core/analise';
import { emReais, emReaisCurto } from '../core/formato';
import { PreferenciasService } from '../core/preferencias.service';
import { Valor } from './valor';

/** Entradas e saídas lado a lado, mês a mês. */
@Component({
  selector: 'app-grafico-fluxo',
  imports: [DatePipe, Valor],
  template: `
    <ul class="legenda">
      <li><i class="entrada"></i>Entradas</li>
      <li><i class="saida"></i>Saídas</li>
    </ul>
    <div class="plano">
      <div class="grade" aria-hidden="true">
        @for (d of divisoes(); track d) {
          <span [style.bottom.%]="(d / topo()) * 100">{{ oculto() ? '••' : curto(d) }}</span>
        }
      </div>
      <div class="meses">
        @for (m of meses(); track m.chave) {
          <button type="button" [attr.aria-label]="descricao(m)" (pointerenter)="ativo.set(m)" (pointerleave)="ativo.set(null)" (focus)="ativo.set(m)" (blur)="ativo.set(null)" (click)="ativo.set(m)">
            <span class="barras">
              <i class="entrada" [style.height.%]="(m.entradas / topo()) * 100"></i>
              <i class="saida" [style.height.%]="(m.saidas / topo()) * 100"></i>
            </span>
            <span class="mes">{{ m.mes | date: 'MMM' }}</span>
          </button>
        }
      </div>
    </div>
    <p class="leitura" aria-hidden="true">
      @if (ativo() ?? ultimo(); as m) {
        <span>{{ m.mes | date: 'MMMM' }}</span>
        <span>Entradas <strong><app-valor [valor]="m.entradas" /></strong></span>
        <span>Saídas <strong><app-valor [valor]="m.saidas" /></strong></span>
      }
    </p>
  `,
  styles: `
    .legenda { display: flex; gap: 1rem; margin-bottom: 0.75rem; color: var(--tinta-2); font-size: 0.875rem; }
    .legenda li { display: flex; align-items: center; gap: 0.4rem; }
    .legenda i { width: 10px; height: 10px; border-radius: 3px; }
    .entrada { background: var(--serie-entrada); }
    .saida { background: var(--serie-saida); }
    .plano { position: relative; height: 200px; padding-left: 52px; }
    .grade { position: absolute; inset: 8px 0 28px 0; }
    .grade span { position: absolute; left: 0; right: 0; height: 0; padding-right: 8px; border-bottom: 1px solid transparent; color: var(--tinta-2); font-size: 12px; line-height: 0; }
    .grade span::after { content: ''; position: absolute; left: 52px; right: 0; border-top: 1px solid var(--linha); }
    .meses { position: relative; display: flex; height: 100%; padding-top: 8px; }
    button { display: flex; flex: 1; flex-direction: column; min-width: 0; padding: 0; border: 0; border-radius: 8px; background: none; }
    button:hover .barras, button:focus-visible .barras { background: color-mix(in oklab, var(--tinta) 6%, transparent); }
    .barras { display: flex; flex: 1; align-items: flex-end; justify-content: center; gap: 2px; border-radius: 6px 6px 0 0; }
    .barras i { width: min(18px, 32%); border-radius: 4px 4px 0 0; transition: height 0.5s var(--mola); }
    .mes { height: 28px; padding-top: 7px; color: var(--tinta-2); font-size: 12px; line-height: 1.3; }
    .leitura { display: flex; flex-wrap: wrap; gap: 0.2rem 1rem; margin-top: 0.75rem; padding-top: 0.75rem; border-top: 1px solid var(--linha); color: var(--tinta-2); font-size: 0.875rem; }
    .leitura > :first-child { min-width: 5.5em; }
    .leitura > :first-child::first-letter { text-transform: uppercase; }
    .leitura strong { color: var(--tinta); font-variant-numeric: tabular-nums; }
  `,
})
export class GraficoFluxo {
  readonly meses = input.required<FluxoMes[]>();

  protected readonly curto = emReaisCurto;
  protected readonly oculto = inject(PreferenciasService).valoresOcultos;
  protected readonly ativo = signal<FluxoMes | null>(null);
  protected readonly ultimo = computed(() => this.meses().at(-1));
  protected readonly divisoes = computed(() => divisoesDoEixo(Math.max(0, ...this.meses().flatMap((m) => [m.entradas, m.saidas])), 3));
  protected readonly topo = computed(() => this.divisoes().at(-1)!);

  protected descricao(m: FluxoMes) {
    const mes = m.mes.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    return this.oculto() ? `${mes}, valores ocultos` : `${mes}: entradas ${emReais(m.entradas)}, saídas ${emReais(m.saidas)}`;
  }
}
