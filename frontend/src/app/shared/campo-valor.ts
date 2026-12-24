import { Component, computed, input, model } from '@angular/core';

const MAXIMO_DIGITOS = 11;

/** Campo de dinheiro que preenche da direita para a esquerda, como em aplicativos de banco. */
@Component({
  selector: 'app-campo-valor',
  template: `
    <span aria-hidden="true">R$</span>
    <input [id]="idCampo()" inputmode="numeric" autocomplete="off" [value]="texto()" [attr.aria-label]="rotulo()" (input)="digitar($event)" (beforeinput)="editar($event)" />
  `,
  styles: `
    :host { display: flex; align-items: baseline; gap: 0.5rem; padding-bottom: 0.4rem; border-bottom: 2px solid var(--linha); }
    :host:focus-within { border-color: var(--primaria); }
    span { color: var(--tinta-2); font-size: 1.25rem; font-weight: 600; }
    input { width: 100%; min-width: 0; padding: 0; border: 0; outline: 0; background: none; font-size: clamp(2.1rem, 1.6rem + 2.4vw, 3rem); font-weight: 680; font-stretch: 112%; letter-spacing: -0.02em; }
  `,
})
export class CampoValor {
  readonly valor = model(0);
  readonly idCampo = input('valor');
  readonly rotulo = input('Valor em reais');

  protected readonly texto = computed(() => this.valor().toLocaleString('pt-BR', { minimumFractionDigits: 2 }));

  /**
   * Um dígito novo entra sempre depois dos centavos, onde quer que o cursor esteja.
   * Inserido no começo do texto, ele multiplicaria o valor.
   */
  protected editar(evento: InputEvent) {
    const campo = evento.target as HTMLInputElement;
    const tudo = campo.selectionStart === 0 && campo.selectionEnd === campo.value.length;
    if (!evento.cancelable || tudo) {
      return;
    }
    if (evento.inputType === 'insertText') {
      evento.preventDefault();
      this.aplicar(campo, campo.value + (evento.data ?? ''));
    } else if (evento.inputType === 'deleteContentBackward' && campo.selectionStart === campo.selectionEnd) {
      evento.preventDefault();
      this.aplicar(campo, campo.value.slice(0, -1));
    }
  }

  /** Colar, substituir a seleção e teclados que não permitem cancelar a edição passam por aqui. */
  protected digitar(evento: Event) {
    const campo = evento.target as HTMLInputElement;
    this.aplicar(campo, campo.value);
  }

  private aplicar(campo: HTMLInputElement, texto: string) {
    const digitos = texto.replace(/\D/g, '').replace(/^0+/, '').slice(0, MAXIMO_DIGITOS);
    this.valor.set(Number(digitos) / 100);
    campo.value = this.texto();
    campo.setSelectionRange(campo.value.length, campo.value.length);
  }
}
