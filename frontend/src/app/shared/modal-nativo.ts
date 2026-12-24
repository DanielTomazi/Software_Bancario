import { Directive, ElementRef, afterNextRender, inject, output } from '@angular/core';

/** Abre o <dialog> nativo como modal: foco preso, Esc e camada superior já vêm do navegador. */
@Directive({
  selector: 'dialog[appModal]',
  host: {
    '(close)': 'fechado.emit()',
    '(click)': 'aoClicar($event)',
  },
})
export class ModalNativo {
  readonly fechado = output<void>();
  private readonly dialogo = inject<ElementRef<HTMLDialogElement>>(ElementRef).nativeElement;

  constructor() {
    afterNextRender(() => this.dialogo.showModal());
  }

  /** Clique no fundo, fora do conteúdo, fecha. */
  protected aoClicar(e: MouseEvent) {
    if (e.target !== this.dialogo) {
      return;
    }
    const r = this.dialogo.getBoundingClientRect();
    const fora = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    if (fora) {
      this.dialogo.close();
    }
  }
}
