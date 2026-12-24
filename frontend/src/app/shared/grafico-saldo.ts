import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, afterNextRender, computed, inject, input, signal, viewChild } from '@angular/core';
import { PontoSaldo, divisoesDoEixo } from '../core/analise';
import { emReaisCurto } from '../core/formato';
import { PreferenciasService } from '../core/preferencias.service';
import { Valor } from './valor';

const ALTURA = 330;
const MARGEM = { topo: 14, direita: 12, base: 28, esquerda: 52 };

/** Evolução diária do saldo, em degraus, porque o saldo só muda quando há movimentação. */
@Component({
  selector: 'app-grafico-saldo',
  imports: [DatePipe, Valor],
  template: `
    <div #area class="area" tabindex="0" role="group"
      aria-label="Gráfico de evolução do saldo. Use as setas para percorrer os dias."
      (pointermove)="mover($event)" (pointerdown)="mover($event)" (pointerleave)="indice.set(null)"
      (keydown)="teclar($event)" (blur)="indice.set(null)">
      <svg [attr.width]="largura()" [attr.height]="altura" aria-hidden="true">
        @for (d of divisoes(); track d) {
          <line class="grade" [attr.x1]="margem.esquerda" [attr.x2]="largura() - margem.direita" [attr.y1]="y(d)" [attr.y2]="y(d)" />
          <text class="eixo" [attr.x]="margem.esquerda - 8" [attr.y]="y(d) + 4" text-anchor="end">{{ oculto() ? '••' : curto(d) }}</text>
        }
        @for (r of rotulos(); track r.x) {
          <text class="eixo" [attr.x]="r.x" [attr.y]="altura - 8" [attr.text-anchor]="r.ancora">{{ r.data | date: 'dd/MM' }}</text>
        }
        <path class="preenchimento" [attr.d]="preenchimento()" />
        <path class="linha" [attr.d]="linha()" />
        @if (ativo(); as a) {
          <line class="mira" [attr.x1]="a.x" [attr.x2]="a.x" [attr.y1]="margem.topo" [attr.y2]="altura - margem.base" />
          <circle class="ponto" [attr.cx]="a.x" [attr.cy]="a.y" r="5" />
        }
      </svg>
      @if (ativo(); as a) {
        <div class="dica" [style.left.px]="a.x" [class.esquerda]="a.x > largura() * 0.6" aria-live="polite">
          <strong><app-valor [valor]="a.ponto.saldo" /></strong>
          <span>{{ a.ponto.data | date: "d 'de' MMMM" }}</span>
        </div>
      }
    </div>
  `,
  styles: `
    .area { position: relative; height: 330px; touch-action: pan-y; border-radius: 8px; }
    svg { display: block; }
    .grade { stroke: var(--linha); }
    .eixo { fill: var(--tinta-2); font-size: 12px; font-variant-numeric: tabular-nums; }
    .linha { fill: none; stroke: var(--serie-entrada); stroke-width: 2; stroke-linejoin: round; stroke-linecap: round; }
    .preenchimento { fill: var(--serie-entrada); opacity: 0.1; }
    .mira { stroke: var(--tinta-2); }
    .ponto { fill: var(--serie-entrada); stroke: var(--superficie); stroke-width: 2; }
    .dica { position: absolute; top: 4px; display: grid; margin-left: 12px; padding: 0.45rem 0.7rem; border-radius: 9px; background: var(--tinta); color: var(--superficie); font-size: 0.85rem; white-space: nowrap; pointer-events: none; }
    .dica.esquerda { transform: translateX(calc(-100% - 24px)); }
  `,
})
export class GraficoSaldo {
  readonly pontos = input.required<PontoSaldo[]>();

  protected readonly altura = ALTURA;
  protected readonly margem = MARGEM;
  protected readonly curto = emReaisCurto;
  protected readonly oculto = inject(PreferenciasService).valoresOcultos;
  protected readonly largura = signal(600);
  protected readonly indice = signal<number | null>(null);
  private readonly area = viewChild.required<ElementRef<HTMLElement>>('area');

  protected readonly divisoes = computed(() => divisoesDoEixo(Math.max(0, ...this.pontos().map((p) => p.saldo))));
  private readonly topo = computed(() => this.divisoes()[this.divisoes().length - 1]);

  protected readonly linha = computed(() => {
    const ps = this.pontos();
    return ps
      .map((p, i) => (i === 0 ? `M${this.x(0)},${this.y(p.saldo)}` : `H${this.x(i)}V${this.y(p.saldo)}`))
      .join('');
  });

  protected readonly preenchimento = computed(() => {
    const n = this.pontos().length;
    return n ? `${this.linha()}V${this.y(0)}H${this.x(0)}Z` : '';
  });

  protected readonly rotulos = computed(() => {
    const n = this.pontos().length;
    const quantos = this.largura() < 480 ? 3 : 5;
    return Array.from({ length: quantos }, (_, k) => {
      const i = Math.round((k * (n - 1)) / (quantos - 1));
      return { x: this.x(i), data: this.pontos()[i]?.data, ancora: k === 0 ? 'start' : k === quantos - 1 ? 'end' : 'middle' };
    });
  });

  protected readonly ativo = computed(() => {
    const i = this.indice();
    const ponto = i === null ? undefined : this.pontos()[i];
    return ponto ? { ponto, x: this.x(i!), y: this.y(ponto.saldo) } : null;
  });

  constructor() {
    const destruir = inject(DestroyRef);
    afterNextRender(() => {
      const observador = new ResizeObserver(([e]) => this.largura.set(Math.round(e.contentRect.width)));
      observador.observe(this.area().nativeElement);
      destruir.onDestroy(() => observador.disconnect());
    });
  }

  protected y(valor: number) {
    return ALTURA - MARGEM.base - (valor / this.topo()) * (ALTURA - MARGEM.base - MARGEM.topo);
  }

  protected mover(e: PointerEvent) {
    const n = this.pontos().length;
    const util = this.largura() - MARGEM.esquerda - MARGEM.direita;
    const x = e.clientX - this.area().nativeElement.getBoundingClientRect().left - MARGEM.esquerda;
    this.indice.set(Math.max(0, Math.min(n - 1, Math.round((x / util) * (n - 1)))));
  }

  protected teclar(e: KeyboardEvent) {
    const n = this.pontos().length;
    const atual = this.indice() ?? n - 1;
    const destino = { ArrowLeft: atual - 1, ArrowRight: atual + 1, Home: 0, End: n - 1 }[e.key];
    if (destino !== undefined) {
      e.preventDefault();
      this.indice.set(Math.max(0, Math.min(n - 1, destino)));
    }
  }

  private x(i: number) {
    const util = this.largura() - MARGEM.esquerda - MARGEM.direita;
    return MARGEM.esquerda + (i / Math.max(1, this.pontos().length - 1)) * util;
  }
}
