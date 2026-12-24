import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, mensagemDeErro } from '../../core/api.service';
import { AvisosService } from '../../core/avisos.service';
import { BancoStore } from '../../core/banco.store';
import { DialogosService } from '../../core/dialogos.service';
import { Conta, NOME_CONTA, TipoConta } from '../../core/modelos';
import { SessaoService } from '../../core/sessao.service';
import { CartaoConta } from '../../shared/cartao-conta';
import { Icone } from '../../shared/icone';
import { ModalNativo } from '../../shared/modal-nativo';

const LIMITE_CONTAS = 5;

@Component({
  selector: 'app-contas',
  imports: [CartaoConta, Icone, ModalNativo],
  templateUrl: './contas.html',
  styleUrl: './contas.scss',
})
export class Contas {
  protected readonly store = inject(BancoStore);
  protected readonly dialogos = inject(DialogosService);
  private readonly api = inject(ApiService);
  private readonly sessao = inject(SessaoService);
  private readonly avisos = inject(AvisosService);

  protected readonly limite = LIMITE_CONTAS;
  protected readonly nomes = NOME_CONTA;
  protected readonly ocupado = signal(false);
  protected readonly encerrando = signal<Conta | null>(null);

  /** Mesmas regras da API: até 5 contas, com no máximo uma poupança e uma conta salário. */
  protected readonly opcoes = computed(() => {
    const contas = this.store.contas();
    const lotado = contas.length >= LIMITE_CONTAS;
    const usos: Record<TipoConta, string> = {
      CORRENTE: 'Para o dia a dia: Pix, transferências e saques.',
      POUPANCA: 'Para guardar dinheiro separado do que você gasta.',
      SALARIO: 'Para receber seu pagamento em um lugar só.',
    };
    return (Object.keys(usos) as TipoConta[]).map((tipo) => {
      const repetida = tipo !== 'CORRENTE' && contas.some((c) => c.tipoConta === tipo);
      return { tipo, uso: usos[tipo], impedimento: repetida ? 'Você já tem uma' : lotado ? 'Limite atingido' : '' };
    });
  });

  protected abrir(tipo: TipoConta) {
    return this.executar(async () => {
      const conta = await firstValueFrom(this.api.abrirConta(this.sessao.usuario()!.id, tipo));
      this.avisos.mostrar(`${NOME_CONTA[tipo]} ${conta.numeroConta} aberta`);
    });
  }

  protected encerrar(conta: Conta, dialogo: HTMLDialogElement) {
    return this.executar(async () => {
      await firstValueFrom(this.api.encerrarConta(conta.id));
      this.avisos.mostrar(`${NOME_CONTA[conta.tipoConta]} ${conta.numeroConta} encerrada`);
    }).finally(() => dialogo.close());
  }

  protected movimentar(conta: Conta, tipo: 'deposito' | 'saque') {
    this.store.selecionar(conta.numeroConta);
    this.dialogos.operacao.set(tipo);
  }

  private async executar(acao: () => Promise<void>) {
    this.ocupado.set(true);
    try {
      await acao();
      await this.store.recarregar();
    } catch (e) {
      this.avisos.mostrar(mensagemDeErro(e), 'erro');
    } finally {
      this.ocupado.set(false);
    }
  }
}
