import { Component, ElementRef, computed, inject, input, output, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { Conta, NOME_CONTA } from '../core/modelos';
import { AvisosService } from '../core/avisos.service';
import { Guilhoche } from './guilhoche';
import { Icone } from './icone';
import { Valor } from './valor';

/** Cartão 3D: inclina com o ponteiro e vira para mostrar os dados da conta. */
@Component({
  selector: 'app-cartao-conta',
  imports: [DatePipe, Guilhoche, Icone, Valor],
  template: `
    <div class="giro" [class.virado]="virado()" [class.selecionada]="selecionada()">
      <div class="face frente" [inert]="virado()">
        <app-guilhoche [semente]="conta().numeroConta" [centro]="[0.86, 0.3]" [escala]="0.5" />
        <button type="button" class="alvo" [attr.aria-pressed]="selecionavel() ? selecionada() : null"
          (click)="selecionavel() ? escolher.emit(conta().numeroConta) : virado.set(true)">
          <span class="tipo">{{ nome() }}</span>
          <strong><app-valor [valor]="conta().saldo" /></strong>
          <span class="numero num">Ag. {{ conta().agencia }} &nbsp; Conta {{ conta().numeroConta }}</span>
        </button>
        <button type="button" class="virar" (click)="virado.set(true)" [attr.aria-label]="'Ver dados da ' + nome()"><app-icone nome="girar" /></button>
      </div>
      <div class="face verso" [inert]="!virado()">
        <dl>
          <div><dt>Titular</dt><dd>{{ conta().nomeUsuario }}</dd></div>
          <div><dt>Agência e conta</dt><dd class="num">{{ conta().agencia }} / {{ conta().numeroConta }}</dd></div>
          <div><dt>Aberta em</dt><dd class="num">{{ conta().dataCriacao | date: 'dd/MM/yyyy' }}</dd></div>
        </dl>
        <button type="button" class="copiar" (click)="copiar()"><app-icone nome="copiar" />Copiar dados</button>
        <button type="button" class="virar" (click)="virado.set(false)" aria-label="Voltar para a frente do cartão"><app-icone nome="girar" /></button>
      </div>
    </div>
  `,
  styleUrl: './cartao-conta.scss',
  host: {
    '[class]': 'conta().tipoConta.toLowerCase()',
    '(pointermove)': 'inclinar($event)',
    '(pointerleave)': 'soltar()',
  },
})
export class CartaoConta {
  readonly conta = input.required<Conta>();
  readonly selecionavel = input(false);
  readonly selecionada = input(false);
  readonly escolher = output<string>();

  protected readonly virado = signal(false);
  protected readonly nome = computed(() => NOME_CONTA[this.conta().tipoConta]);
  private readonly el = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly avisos = inject(AvisosService);

  protected inclinar(e: PointerEvent) {
    if (e.pointerType !== 'mouse') {
      return;
    }
    const r = this.el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    this.el.style.setProperty('--rx', `${(-y * 9).toFixed(2)}deg`);
    this.el.style.setProperty('--ry', `${(x * 11).toFixed(2)}deg`);
    this.el.style.setProperty('--luz', `${((x + 0.5) * 100).toFixed(0)}% ${((y + 0.5) * 100).toFixed(0)}%`);
  }

  protected soltar() {
    this.el.style.setProperty('--rx', '0deg');
    this.el.style.setProperty('--ry', '0deg');
  }

  protected async copiar() {
    const c = this.conta();
    try {
      await navigator.clipboard.writeText(`${c.nomeUsuario}\nAgência ${c.agencia}\n${this.nome()} ${c.numeroConta}`);
      this.avisos.mostrar('Dados da conta copiados');
    } catch {
      this.avisos.mostrar('O navegador não permitiu copiar', 'erro');
    }
  }
}
