import { Component, computed, inject, input, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, mensagemDeErro } from '../core/api.service';
import { BancoStore } from '../core/banco.store';
import { DialogosService } from '../core/dialogos.service';
import { NOME_CONTA } from '../core/modelos';
import { CampoValor } from './campo-valor';
import { Icone } from './icone';
import { ModalNativo } from './modal-nativo';
import { Valor } from './valor';

/** Depósito ou saque em uma das contas do próprio cliente. */
@Component({
  selector: 'app-operacao',
  imports: [FormsModule, CampoValor, Icone, ModalNativo, Valor],
  template: `
    <dialog #d appModal aria-labelledby="titulo-operacao" (fechado)="dialogos.operacao.set(null)">
      <form (ngSubmit)="enviar(d)">
        <header>
          <h2 id="titulo-operacao">{{ deposito() ? 'Depositar' : 'Sacar' }}</h2>
          <button type="button" class="botao icone" aria-label="Fechar" (click)="d.close()"><app-icone nome="fechar" /></button>
        </header>
        <app-campo-valor [(valor)]="valor" idCampo="valor-operacao" />
        <label class="campo">
          <span>Conta</span>
          <select class="controle" name="conta" [(ngModel)]="numero">
            @for (c of store.contas(); track c.id) {
              <option [value]="c.numeroConta">{{ nomes[c.tipoConta] }} {{ c.numeroConta }}</option>
            }
          </select>
          @if (conta(); as c) {
            <small>Saldo: <app-valor [valor]="c.saldo" /></small>
          }
        </label>
        <label class="campo">
          <span>Descrição (opcional)</span>
          <input class="controle" name="descricao" maxlength="140" autocomplete="off" [(ngModel)]="descricao" />
        </label>
        @if (erro()) {
          <p class="alerta" role="alert"><app-icone nome="alerta" />{{ erro() }}</p>
        }
        <button class="botao primario" [disabled]="valor() <= 0 || enviando()">{{ enviando() ? 'Enviando...' : deposito() ? 'Depositar' : 'Sacar' }}</button>
      </form>
    </dialog>
  `,
  styles: `
    dialog { width: min(420px, calc(100vw - 2rem)); }
    form { display: grid; gap: 1.25rem; padding: 1.5rem; }
    header { display: flex; align-items: center; justify-content: space-between; }
  `,
})
export class Operacao {
  readonly tipo = input.required<'deposito' | 'saque'>();
  protected readonly store = inject(BancoStore);
  protected readonly dialogos = inject(DialogosService);
  private readonly api = inject(ApiService);
  protected readonly nomes = NOME_CONTA;

  protected readonly deposito = computed(() => this.tipo() === 'deposito');
  protected readonly valor = signal(0);
  protected readonly numero = signal(this.store.numeroSelecionado() ?? '');
  protected readonly descricao = signal('');
  protected readonly erro = signal('');
  protected readonly enviando = signal(false);
  protected readonly conta = computed(() => this.store.contas().find((c) => c.numeroConta === this.numero()));

  protected async enviar(dialogo: HTMLDialogElement) {
    const conta = this.conta();
    if (!conta || this.valor() <= 0 || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.erro.set('');
    try {
      const dados = {
        numeroConta: conta.numeroConta,
        agencia: conta.agencia,
        valor: this.valor(),
        descricao: this.descricao().trim() || undefined,
      };
      const transacao = await firstValueFrom(this.deposito() ? this.api.depositar(dados) : this.api.sacar(dados));
      this.store.recarregar();
      if (transacao.sucesso) {
        dialogo.close();
        this.dialogos.comprovante.set(transacao);
      } else {
        this.erro.set(transacao.motivoFalha ?? 'Operação recusada');
      }
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
