import { CdkDrag, CdkDragDrop, CdkDragHandle, CdkDropList, moveItemInArray } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { diasAtras, fluxoPorMes, maioresDestinos, saldoPorDia } from '../../core/analise';
import { BancoStore } from '../../core/banco.store';
import { DialogosService } from '../../core/dialogos.service';
import { primeiroNome } from '../../core/formato';
import { NOME_CONTA } from '../../core/modelos';
import { SessaoService } from '../../core/sessao.service';
import { CartaoConta } from '../../shared/cartao-conta';
import { GraficoFluxo } from '../../shared/grafico-fluxo';
import { GraficoSaldo } from '../../shared/grafico-saldo';
import { Icone } from '../../shared/icone';
import { LinhaTransacao } from '../../shared/linha-transacao';
import { Valor } from '../../shared/valor';

const BLOCOS = { saldo: 'Evolução do saldo', recentes: 'Últimas movimentações', fluxo: 'Entradas e saídas', destinos: 'Para onde foi o dinheiro' } as const;
type Bloco = keyof typeof BLOCOS;
const ORDEM_PADRAO = Object.keys(BLOCOS) as Bloco[];
const CHAVE_ORDEM = 'lastro.painel';

@Component({
  selector: 'app-painel',
  imports: [CdkDrag, CdkDragHandle, CdkDropList, DatePipe, RouterLink, CartaoConta, GraficoFluxo, GraficoSaldo, Icone, LinhaTransacao, Valor],
  templateUrl: './painel.html',
  styleUrl: './painel.scss',
})
export class Painel {
  protected readonly store = inject(BancoStore);
  protected readonly dialogos = inject(DialogosService);
  private readonly sessao = inject(SessaoService);

  protected readonly titulos = BLOCOS;
  protected readonly periodos = [30, 90, 180];
  protected readonly dias = signal(90);
  protected readonly organizando = signal(false);
  protected readonly ordem = signal<Bloco[]>(this.lerOrdem());
  protected readonly emTabela = signal<ReadonlySet<Bloco>>(new Set());

  protected readonly saudacao = computed(() => {
    const hora = new Date().getHours();
    const cumprimento = hora < 12 ? 'Bom dia' : hora < 18 ? 'Boa tarde' : 'Boa noite';
    return `${cumprimento}, ${primeiroNome(this.sessao.usuario()?.nome ?? '')}`;
  });

  protected readonly nomeConta = computed(() => {
    const c = this.store.conta();
    return c ? `${NOME_CONTA[c.tipoConta]} ${c.numeroConta}` : '';
  });

  private readonly doPeriodo = computed(() => {
    const inicio = diasAtras(this.dias() - 1);
    return this.store.transacoes().filter((t) => new Date(t.dataTransacao) >= inicio);
  });

  protected readonly pontos = computed(() => {
    const c = this.store.conta();
    return c ? saldoPorDia(c.saldo, this.store.transacoes(), c.numeroConta, this.dias()) : [];
  });

  /** Na tabela entram só os dias em que o saldo mudou, do mais recente para o mais antigo. */
  protected readonly mudancasDeSaldo = computed(() =>
    this.pontos().filter((p, i, todos) => i === 0 || p.saldo !== todos[i - 1].saldo).reverse(),
  );

  protected readonly meses = computed(() => {
    const c = this.store.conta();
    return c ? fluxoPorMes(this.doPeriodo(), c.numeroConta, diasAtras(this.dias() - 1)) : [];
  });

  protected readonly destinos = computed(() => {
    const c = this.store.conta();
    const lista = c ? maioresDestinos(this.doPeriodo(), c.numeroConta) : [];
    const maior = lista[0]?.total ?? 1;
    return lista.map((d) => ({ ...d, parte: (d.total / maior) * 100 }));
  });

  protected readonly recentes = computed(() => this.store.transacoes().slice(0, 5));

  protected soltar(e: CdkDragDrop<unknown>) {
    this.mover(e.previousIndex, e.currentIndex);
  }

  protected mover(de: number, para: number) {
    if (para < 0 || para >= this.ordem().length) {
      return;
    }
    const nova = [...this.ordem()];
    moveItemInArray(nova, de, para);
    this.ordem.set(nova);
    localStorage.setItem(CHAVE_ORDEM, JSON.stringify(nova));
  }

  protected alternarTabela(bloco: Bloco) {
    this.emTabela.update((atual) => {
      const novo = new Set(atual);
      if (!novo.delete(bloco)) {
        novo.add(bloco);
      }
      return novo;
    });
  }

  private lerOrdem(): Bloco[] {
    try {
      const salva = JSON.parse(localStorage.getItem(CHAVE_ORDEM) ?? '[]') as Bloco[];
      return salva.length === ORDEM_PADRAO.length && ORDEM_PADRAO.every((b) => salva.includes(b)) ? salva : ORDEM_PADRAO;
    } catch {
      return ORDEM_PADRAO;
    }
  }
}
