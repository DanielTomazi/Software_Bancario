import { Component, DestroyRef, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { emReais } from '../core/formato';
import { PreferenciasService } from '../core/preferencias.service';

/** Valor em reais que respeita o modo discreto e, se pedido, conta até o novo saldo. */
@Component({
  selector: 'app-valor',
  template: `
    @if (preferencias.valoresOcultos()) {
      <span aria-hidden="true">R$ ••••</span><span class="so-leitor">Valor oculto</span>
    } @else {
      <span [attr.aria-hidden]="animar() || null">{{ sinal() }}{{ texto() }}</span>
      @if (animar()) {
        <span class="so-leitor">{{ sinal() }}{{ final() }}</span>
      }
    }
  `,
  styles: `:host { white-space: nowrap; }`,
})
export class Valor {
  readonly valor = input.required<number>();
  readonly animar = input(false);
  readonly sinal = input('');

  protected readonly preferencias = inject(PreferenciasService);
  private readonly exibido = signal(0);
  private quadro = 0;

  protected readonly texto = computed(() => emReais(this.animar() ? this.exibido() : this.valor()));
  protected readonly final = computed(() => emReais(this.valor()));

  constructor() {
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;
    effect(() => {
      const alvo = this.valor();
      if (!this.animar()) {
        return;
      }
      cancelAnimationFrame(this.quadro);
      const partida = untracked(this.exibido);
      if (semMovimento || partida === alvo) {
        this.exibido.set(alvo);
        return;
      }
      const inicio = performance.now();
      const passo = (agora: number) => {
        const p = Math.min((agora - inicio) / 700, 1);
        this.exibido.set(p === 1 ? alvo : partida + (alvo - partida) * (1 - (1 - p) ** 4));
        if (p < 1) {
          this.quadro = requestAnimationFrame(passo);
        }
      };
      this.quadro = requestAnimationFrame(passo);
    });
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.quadro));
  }
}
