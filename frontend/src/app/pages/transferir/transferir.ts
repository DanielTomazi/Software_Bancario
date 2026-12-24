import { DatePipe } from '@angular/common';
import { Component, DestroyRef, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { catchError, debounceTime, distinctUntilChanged, firstValueFrom, map, of, switchMap, tap } from 'rxjs';
import { ApiService, mensagemDeErro } from '../../core/api.service';
import { BancoStore } from '../../core/banco.store';
import { DialogosService } from '../../core/dialogos.service';
import { emReais, iniciais } from '../../core/formato';
import { Destinatario, NOME_CONTA, Transacao } from '../../core/modelos';
import { CampoValor } from '../../shared/campo-valor';
import { DeslizarConfirmar } from '../../shared/deslizar-confirmar';
import { Icone } from '../../shared/icone';
import { Valor } from '../../shared/valor';

const LIMITE_PIX = 20_000;
type Etapa = 'quem' | 'quanto' | 'revisar' | 'pronto';

@Component({
  selector: 'app-transferir',
  imports: [DatePipe, FormsModule, RouterLink, CampoValor, DeslizarConfirmar, Icone, Valor],
  templateUrl: './transferir.html',
  styleUrl: './transferir.scss',
})
export class Transferir {
  protected readonly store = inject(BancoStore);
  protected readonly dialogos = inject(DialogosService);
  private readonly api = inject(ApiService);
  private readonly titulo = viewChild<ElementRef<HTMLElement>>('titulo');

  protected readonly nomes = NOME_CONTA;
  protected readonly iniciais = iniciais;
  protected readonly etapas: { id: Etapa; nome: string }[] = [
    { id: 'quem', nome: 'Quem recebe' },
    { id: 'quanto', nome: 'Quanto' },
    { id: 'revisar', nome: 'Revisão' },
  ];

  protected readonly etapa = signal<Etapa>('quem');
  protected readonly indiceEtapa = computed(() => {
    const i = this.etapas.findIndex((e) => e.id === this.etapa());
    return i < 0 ? this.etapas.length : i;
  });

  protected readonly chave = signal('');
  protected readonly procurando = signal(false);
  protected readonly erroBusca = signal('');
  protected readonly destinatario = signal<Destinatario | null>(null);

  protected readonly modalidade = signal<'PIX' | 'TRANSFERENCIA'>('PIX');
  protected readonly valor = signal(0);
  protected readonly descricao = signal('');
  private readonly origemEscolhida = signal('');
  protected readonly enviando = signal(false);
  protected readonly erro = signal('');
  protected readonly resultado = signal<Transacao | null>(null);

  protected readonly origens = computed(() =>
    this.store.contas().filter((c) => c.numeroConta !== this.destinatario()?.numeroConta),
  );
  protected readonly origem = computed(
    () => this.origens().find((c) => c.numeroConta === (this.origemEscolhida() || this.store.numeroSelecionado())) ?? this.origens()[0],
  );

  protected readonly problemaValor = computed(() => {
    const valor = this.valor();
    const conta = this.origem();
    if (!conta) return 'Você precisa de outra conta para enviar este valor.';
    if (valor > conta.saldo) return 'O valor é maior que o saldo desta conta.';
    if (this.modalidade() === 'PIX' && valor > LIMITE_PIX) return `O Pix tem limite de ${emReais(LIMITE_PIX)}. Use a transferência.`;
    return '';
  });

  /** Pessoas para quem a conta selecionada já enviou dinheiro, da mais recente para a mais antiga. */
  protected readonly recentes = computed(() => {
    const vistos = new Map<string, string>();
    for (const t of this.store.transacoes()) {
      if (t.numeroContaOrigem === this.store.numeroSelecionado() && t.numeroContaDestino && t.nomeDestino && !vistos.has(t.numeroContaDestino)) {
        vistos.set(t.numeroContaDestino, t.nomeDestino === t.nomeOrigem ? `Sua conta ${t.numeroContaDestino}` : t.nomeDestino);
      }
    }
    return [...vistos].slice(0, 6).map(([numero, nome]) => ({ numero, nome, sigla: nome.startsWith('Sua conta') ? 'EU' : iniciais(nome) }));
  });

  constructor() {
    toObservable(this.chave)
      .pipe(
        map((c) => c.trim()),
        distinctUntilChanged(),
        tap((c) => {
          this.destinatario.set(null);
          this.erroBusca.set('');
          this.procurando.set(this.completa(c));
        }),
        debounceTime(350),
        switchMap((c) =>
          this.completa(c)
            ? this.api.localizarDestinatario(c).pipe(
                catchError((e) => {
                  this.erroBusca.set(mensagemDeErro(e));
                  return of(null);
                }),
              )
            : of(null),
        ),
        takeUntilDestroyed(inject(DestroyRef)),
      )
      .subscribe((d) => {
        this.procurando.set(false);
        this.destinatario.set(d);
      });
  }

  protected escolherOrigem(numero: string) {
    this.origemEscolhida.set(numero);
  }

  protected irPara(etapa: Etapa) {
    this.erro.set('');
    this.etapa.set(etapa);
    // Leva o leitor de tela e o teclado para o começo da nova etapa.
    setTimeout(() => this.titulo()?.nativeElement.focus());
  }

  protected async enviar() {
    const origem = this.origem();
    const destino = this.destinatario();
    if (!origem || !destino || this.enviando()) {
      return;
    }
    this.enviando.set(true);
    this.erro.set('');
    try {
      const dados = {
        numeroContaOrigem: origem.numeroConta,
        agenciaOrigem: origem.agencia,
        numeroContaDestino: destino.numeroConta,
        agenciaDestino: destino.agencia,
        valor: this.valor(),
        descricao: this.descricao().trim() || undefined,
      };
      const transacao = await firstValueFrom(this.modalidade() === 'PIX' ? this.api.enviarPix(dados) : this.api.transferir(dados));
      this.store.recarregar();
      if (transacao.sucesso) {
        this.resultado.set(transacao);
        this.irPara('pronto');
      } else {
        this.erro.set(`Envio recusado: ${transacao.motivoFalha ?? 'tente de novo'}`);
      }
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }

  protected recomecar() {
    this.chave.set('');
    this.destinatario.set(null);
    this.valor.set(0);
    this.descricao.set('');
    this.resultado.set(null);
    this.irPara('quem');
  }

  /** Evita consultar a cada tecla: só busca quando a chave já pode existir. */
  private completa(chave: string) {
    return /^\S+@\S+\.\S+$/.test(chave) || [8, 11].includes(chave.replace(/\D/g, '').length);
  }
}
