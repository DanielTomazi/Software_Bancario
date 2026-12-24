import { ScrollingModule } from '@angular/cdk/scrolling';
import { Component, computed, inject, signal } from '@angular/core';
import { contraparte, diasAtras, ehEntrada } from '../../core/analise';
import { BancoStore } from '../../core/banco.store';
import { chaveDoDia } from '../../core/formato';
import { NOME_CONTA, NOME_TRANSACAO, TipoTransacao, Transacao } from '../../core/modelos';
import { Icone } from '../../shared/icone';
import { LinhaTransacao } from '../../shared/linha-transacao';
import { Valor } from '../../shared/valor';

type Linha = { chave: string; dia: string } | { chave: string; transacao: Transacao };

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

@Component({
  selector: 'app-extrato',
  imports: [ScrollingModule, Icone, LinhaTransacao, Valor],
  templateUrl: './extrato.html',
  styleUrl: './extrato.scss',
})
export class Extrato {
  protected readonly store = inject(BancoStore);
  protected readonly nomes = NOME_CONTA;
  protected readonly nomesTransacao = NOME_TRANSACAO;
  protected readonly tipos = Object.keys(NOME_TRANSACAO) as TipoTransacao[];
  protected readonly periodos = [
    { dias: 7, nome: '7 dias' },
    { dias: 30, nome: '30 dias' },
    { dias: 90, nome: '90 dias' },
    { dias: 365, nome: '1 ano' },
  ];

  protected readonly dias = signal(90);
  protected readonly busca = signal('');
  protected readonly tipo = signal<TipoTransacao | ''>('');
  protected readonly sentido = signal<'' | 'entrada' | 'saida'>('');

  protected readonly filtradas = computed(() => {
    const conta = this.store.numeroSelecionado() ?? '';
    const inicio = diasAtras(this.dias() - 1);
    const termo = normalizar(this.busca().trim());
    return this.store.transacoes().filter((t) => {
      const entrada = ehEntrada(t, conta);
      return (
        new Date(t.dataTransacao) >= inicio &&
        (!this.tipo() || t.tipoTransacao === this.tipo()) &&
        (!this.sentido() || (this.sentido() === 'entrada') === entrada) &&
        (!termo || normalizar(`${contraparte(t, conta)} ${t.descricao ?? ''} ${NOME_TRANSACAO[t.tipoTransacao]} ${t.valor.toFixed(2).replace('.', ',')}`).includes(termo))
      );
    });
  });

  protected readonly resumo = computed(() => {
    const conta = this.store.numeroSelecionado() ?? '';
    let entradas = 0;
    let saidas = 0;
    for (const t of this.filtradas()) {
      if (t.sucesso) {
        const centavos = Math.round(t.valor * 100);
        ehEntrada(t, conta) ? (entradas += centavos) : (saidas += centavos);
      }
    }
    return { entradas: entradas / 100, saidas: saidas / 100 };
  });

  /** Cabeçalhos de dia e transações na mesma lista, para a rolagem virtual tratar tudo igual. */
  protected readonly linhas = computed<Linha[]>(() => {
    const linhas: Linha[] = [];
    let ultimo = '';
    for (const t of this.filtradas()) {
      const data = new Date(t.dataTransacao);
      const chave = chaveDoDia(data);
      if (chave !== ultimo) {
        linhas.push({ chave, dia: this.nomeDoDia(data, chave) });
        ultimo = chave;
      }
      linhas.push({ chave: `t${t.id}`, transacao: t });
    }
    return linhas;
  });

  protected readonly filtrando = computed(() => !!(this.busca() || this.tipo() || this.sentido()));
  protected readonly identificar = (_: number, l: Linha) => l.chave;

  protected limpar() {
    this.busca.set('');
    this.tipo.set('');
    this.sentido.set('');
  }

  protected exportar() {
    const conta = this.store.numeroSelecionado() ?? '';
    // Aspas duplicadas para o CSV; o apóstrofo impede que a planilha execute o texto como fórmula.
    const celula = (v: string) => `"${(/^[=+\-@\t\r]/.test(v) ? `'${v}` : v).replaceAll('"', '""')}"`;
    const linhas = this.filtradas().map((t) =>
      [
        celula(new Date(t.dataTransacao).toLocaleString('pt-BR')),
        celula(NOME_TRANSACAO[t.tipoTransacao]),
        celula(contraparte(t, conta)),
        celula(t.descricao ?? ''),
        (t.valor * (ehEntrada(t, conta) ? 1 : -1)).toFixed(2).replace('.', ','),
        celula(t.sucesso ? 'Concluída' : `Recusada: ${t.motivoFalha ?? ''}`),
      ].join(';'),
    );
    const csv = '\ufeff' + ['Data;Tipo;Quem;Descrição;Valor;Situação', ...linhas].join('\r\n');
    const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `extrato-${conta}-${chaveDoDia(new Date())}.csv`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  private nomeDoDia(data: Date, chave: string) {
    if (chave === chaveDoDia(new Date())) return 'Hoje';
    if (chave === chaveDoDia(diasAtras(1))) return 'Ontem';
    const nome = data.toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });
    return nome[0].toUpperCase() + nome.slice(1);
  }
}
