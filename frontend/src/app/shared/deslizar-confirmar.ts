import { Component, ElementRef, input, output, signal, viewChild } from '@angular/core';
import { Icone } from './icone';

/** Arrastar até o fim evita envios por toque acidental. No teclado, Enter ou espaço confirmam. */
@Component({
  selector: 'app-deslizar-confirmar',
  imports: [Icone],
  template: `
    <div #trilho class="trilho" [class.solto]="!arrastando()" [class.ocupado]="ocupado()">
      <span class="feito" [style.width.px]="posicao() + 56"></span>
      <span class="texto" aria-hidden="true">{{ ocupado() ? 'Enviando...' : texto() }}</span>
      <button #botao type="button" [disabled]="ocupado()" [attr.aria-label]="rotulo()" [style.transform]="'translateX(' + posicao() + 'px)'"
        (pointerdown)="iniciar($event)" (pointermove)="mover($event)" (pointerup)="terminar()" (pointercancel)="cancelar()" (keydown.enter)="confirmar.emit()" (keydown.space)="$event.preventDefault(); confirmar.emit()">
        <app-icone nome="setaDireita" />
      </button>
    </div>
  `,
  styles: `
    .trilho { position: relative; height: 60px; padding: 4px; border-radius: 16px; background: var(--primaria-suave); overflow: hidden; user-select: none; }
    .feito { position: absolute; inset: 4px auto 4px 4px; border-radius: 12px; background: var(--primaria); opacity: 0.25; }
    .texto { position: absolute; inset: 0; display: grid; place-items: center; padding-left: 56px; color: var(--tinta); font-weight: 600; pointer-events: none; }
    button { position: relative; display: grid; place-items: center; width: 56px; height: 52px; border: 0; border-radius: 12px; background: var(--primaria); color: var(--sobre-primaria); cursor: grab; touch-action: none; }
    button:active { cursor: grabbing; }
    .solto button { transition: transform 0.3s var(--mola); }
    .solto .feito { transition: width 0.3s var(--mola); }
    .ocupado { opacity: 0.7; }
  `,
})
export class DeslizarConfirmar {
  readonly texto = input('Deslize para confirmar');
  readonly rotulo = input('Confirmar');
  readonly ocupado = input(false);
  readonly confirmar = output<void>();

  protected readonly posicao = signal(0);
  protected readonly arrastando = signal(false);
  private readonly trilho = viewChild.required<ElementRef<HTMLElement>>('trilho');
  private partida = 0;

  private get limite() {
    return this.trilho().nativeElement.clientWidth - 64;
  }

  protected iniciar(e: PointerEvent) {
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
    this.partida = e.clientX;
    this.arrastando.set(true);
  }

  protected mover(e: PointerEvent) {
    if (this.arrastando()) {
      this.posicao.set(Math.max(0, Math.min(this.limite, e.clientX - this.partida)));
    }
  }

  protected terminar() {
    const completo = this.arrastando() && this.posicao() >= this.limite * 0.92;
    this.cancelar();
    if (completo) {
      this.confirmar.emit();
    }
  }

  protected cancelar() {
    this.arrastando.set(false);
    this.posicao.set(0);
  }
}
