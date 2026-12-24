import { DatePipe } from '@angular/common';
import { Component, computed, inject, input } from '@angular/core';
import { AvisosService } from '../core/avisos.service';
import { DialogosService } from '../core/dialogos.service';
import { emReais } from '../core/formato';
import { NOME_TRANSACAO, Transacao } from '../core/modelos';
import { Icone } from './icone';
import { ModalNativo } from './modal-nativo';

@Component({
  selector: 'app-comprovante',
  imports: [DatePipe, Icone, ModalNativo],
  template: `
    <dialog #d appModal class="comprovante" aria-labelledby="titulo-comprovante" (fechado)="dialogos.comprovante.set(null)">
      <header>
        <h2 id="titulo-comprovante">{{ t().sucesso ? 'Comprovante de ' + nomeNaFrase() : tipo() + (feminino() ? ' recusada' : ' recusado') }}</h2>
        <button type="button" class="botao icone acoes" aria-label="Fechar" (click)="d.close()"><app-icone nome="fechar" /></button>
      </header>
      <p class="valor">{{ valor() }}</p>
      @if (!t().sucesso) {
        <p class="alerta"><app-icone nome="alerta" />{{ t().motivoFalha }}. Nenhum valor foi movimentado.</p>
      }
      <dl>
        <div><dt>Data e hora</dt><dd class="num">{{ t().dataTransacao | date: 'dd/MM/yyyy HH:mm:ss' }}</dd></div>
        @if (t().numeroContaOrigem) {
          <div><dt>De</dt><dd>{{ t().nomeOrigem }}<br /><span class="num">Conta {{ t().numeroContaOrigem }}</span></dd></div>
        }
        @if (t().numeroContaDestino) {
          <div><dt>Para</dt><dd>{{ t().nomeDestino }}<br /><span class="num">Conta {{ t().numeroContaDestino }}</span></dd></div>
        }
        @if (t().descricao) {
          <div><dt>Descrição</dt><dd>{{ t().descricao }}</dd></div>
        }
        <div><dt>Número da transação</dt><dd class="num">{{ t().id }}</dd></div>
      </dl>
      <footer class="acoes">
        <button type="button" class="botao" (click)="imprimir()"><app-icone nome="imprimir" />Imprimir</button>
        <button type="button" class="botao primario" (click)="compartilhar()"><app-icone nome="compartilhar" />Compartilhar</button>
      </footer>
    </dialog>
  `,
  styles: `
    dialog { width: min(440px, calc(100vw - 2rem)); padding: 1.5rem; }
    header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; }
    .valor { margin: 0.75rem 0 1rem; font-size: 2.1rem; font-weight: 680; font-stretch: 112%; letter-spacing: -0.02em; }
    dl { margin-top: 1rem; }
    dl div { display: flex; justify-content: space-between; gap: 1.5rem; padding: 0.7rem 0; border-top: 1px solid var(--linha); }
    dt { color: var(--tinta-2); }
    dd { font-weight: 600; text-align: right; overflow-wrap: anywhere; }
    dd span { color: var(--tinta-2); font-weight: 400; font-size: 0.9rem; }
    footer { display: grid; grid-template-columns: 1fr 1fr; gap: 0.6rem; margin-top: 1rem; }
  `,
})
export class Comprovante {
  readonly t = input.required<Transacao>();
  protected readonly dialogos = inject(DialogosService);
  private readonly avisos = inject(AvisosService);
  protected readonly tipo = computed(() => NOME_TRANSACAO[this.t().tipoTransacao]);
  protected readonly feminino = computed(() => this.t().tipoTransacao === 'TRANSFERENCIA');
  protected readonly nomeNaFrase = computed(() => (this.t().tipoTransacao === 'PIX' ? 'Pix' : this.tipo().toLowerCase()));
  protected readonly valor = computed(() => emReais(this.t().valor));

  protected imprimir() {
    print();
  }

  protected async compartilhar() {
    const t = this.t();
    const texto = [
      `${this.tipo()} de ${this.valor()}${t.sucesso ? '' : ' (recusada)'}`,
      new Date(t.dataTransacao).toLocaleString('pt-BR'),
      t.nomeOrigem && `De: ${t.nomeOrigem}`,
      t.nomeDestino && `Para: ${t.nomeDestino}`,
      `Transação ${t.id}`,
    ].filter(Boolean).join('\n');

    if (navigator.share) {
      // Rejeita também quando a pessoa cancela, e isso não é um erro.
      await navigator.share({ title: 'Comprovante Lastro', text: texto }).catch(() => undefined);
      return;
    }
    try {
      await navigator.clipboard.writeText(texto);
      this.avisos.mostrar('Comprovante copiado');
    } catch {
      this.avisos.mostrar('O navegador não permitiu copiar', 'erro');
    }
  }
}
