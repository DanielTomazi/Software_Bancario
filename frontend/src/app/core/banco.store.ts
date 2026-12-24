import { Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { diasAtras } from './analise';
import { ApiService, mensagemDeErro } from './api.service';
import { AvisosService } from './avisos.service';
import { emReais } from './formato';
import { Conta, Transacao } from './modelos';
import { PreferenciasService } from './preferencias.service';
import { SessaoService } from './sessao.service';
import { TempoRealService } from './tempo-real.service';

const DIAS_CARREGADOS = 365;

/** Estado das contas do cliente, compartilhado por todas as páginas e atualizado em tempo real. */
@Injectable({ providedIn: 'root' })
export class BancoStore {
  private readonly api = inject(ApiService);
  private readonly sessao = inject(SessaoService);
  private readonly avisos = inject(AvisosService);
  private readonly preferencias = inject(PreferenciasService);
  private readonly tempoReal = inject(TempoRealService);
  private consulta = 0;

  readonly contas = signal<Conta[]>([]);
  readonly numeroSelecionado = signal<string | null>(null);
  readonly transacoes = signal<Transacao[]>([]);
  readonly carregando = signal(true);
  readonly erro = signal('');

  readonly conta = computed(() => this.contas().find((c) => c.numeroConta === this.numeroSelecionado()) ?? null);
  readonly saldoTotal = computed(() => this.contas().reduce((soma, c) => soma + Math.round(c.saldo * 100), 0) / 100);

  constructor() {
    effect((limpar) => {
      const token = this.sessao.token();
      if (!token || untracked(this.sessao.admin)) {
        this.limpar();
        return;
      }
      untracked(() => this.recarregar());
      limpar(
        this.tempoReal.acompanhar(token, (m) => {
          if (m.entrada) {
            const valor = this.preferencias.valoresOcultos() ? 'um valor' : emReais(m.transacao.valor);
            this.avisos.mostrar(`Você recebeu ${valor} de ${m.transacao.nomeOrigem ?? 'um depósito'}`, 'entrada');
          }
          this.recarregar();
        }),
      );
    });
  }

  selecionar(numero: string) {
    if (numero !== this.numeroSelecionado()) {
      this.numeroSelecionado.set(numero);
      this.recarregar();
    }
  }

  async recarregar() {
    const usuario = this.sessao.usuario();
    if (!usuario) {
      return;
    }
    const consulta = ++this.consulta;
    this.carregando.set(true);
    this.erro.set('');
    try {
      const contas = await firstValueFrom(this.api.listarContas(usuario.id));
      contas.sort((a, b) => a.id - b.id);
      const numero = contas.find((c) => c.numeroConta === this.numeroSelecionado())?.numeroConta ?? contas[0]?.numeroConta ?? null;
      const transacoes = numero
        ? await firstValueFrom(this.api.transacoesPorPeriodo(numero, diasAtras(DIAS_CARREGADOS), new Date(Date.now() + 60_000)))
        : [];

      // Uma resposta antiga não pode sobrescrever a escolha mais recente.
      if (consulta === this.consulta) {
        this.contas.set(contas);
        this.numeroSelecionado.set(numero);
        this.transacoes.set(transacoes);
      }
    } catch (e) {
      if (consulta === this.consulta) {
        this.erro.set(mensagemDeErro(e));
      }
    } finally {
      if (consulta === this.consulta) {
        this.carregando.set(false);
      }
    }
  }

  private limpar() {
    this.consulta++;
    this.contas.set([]);
    this.transacoes.set([]);
    this.numeroSelecionado.set(null);
    this.carregando.set(true);
  }
}
