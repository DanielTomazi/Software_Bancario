import { Component, ElementRef, computed, inject, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { contraparte } from '../core/analise';
import { BancoStore } from '../core/banco.store';
import { DialogosService } from '../core/dialogos.service';
import { emReais } from '../core/formato';
import { NOME_CONTA } from '../core/modelos';
import { PreferenciasService } from '../core/preferencias.service';
import { SessaoService } from '../core/sessao.service';
import { Icone, NomeIcone } from './icone';
import { ModalNativo } from './modal-nativo';

interface Comando {
  id: string;
  grupo: 'Ações' | 'Páginas' | 'Contas' | 'Transações';
  nome: string;
  detalhe?: string;
  icone: NomeIcone;
  executar: () => void;
}

const normalizar = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Busca global aberta com Ctrl+K: páginas, ações, contas e transações no mesmo lugar. */
@Component({
  selector: 'app-paleta-comandos',
  imports: [Icone, ModalNativo],
  template: `
    <dialog #d appModal aria-label="Buscar no Lastro" (fechado)="dialogos.paleta.set(false)" (keydown)="teclar($event)">
      <div class="busca">
        <app-icone nome="busca" />
        <input autofocus type="text" role="combobox" aria-expanded="true" aria-controls="resultados" autocomplete="off"
          placeholder="Buscar páginas, ações e transações" aria-label="Buscar"
          [attr.aria-activedescendant]="visiveis().length ? 'cmd-' + ativo() : null" [value]="termo()" (input)="buscar($event)" />
        <button type="button" class="fechar" aria-label="Fechar busca" (click)="d.close()"><app-icone nome="fechar" /></button>
      </div>
      <ul #lista id="resultados" role="listbox" aria-label="Resultados">
        @for (c of visiveis(); track c.id; let i = $index) {
          @if (i === 0 || visiveis()[i - 1].grupo !== c.grupo) {
            <li class="grupo" role="presentation">{{ c.grupo }}</li>
          }
          <li role="option" [id]="'cmd-' + i" [attr.aria-selected]="i === ativo()" (pointermove)="ativo.set(i)" (click)="executar(c)">
            <app-icone [nome]="c.icone" /><span>{{ c.nome }}</span>
            @if (c.detalhe) { <small class="num">{{ c.detalhe }}</small> }
          </li>
        } @empty {
          <li class="vazio" role="presentation">Nada encontrado para "{{ termo() }}"</li>
        }
      </ul>
    </dialog>
  `,
  styles: `
    dialog { width: min(600px, calc(100vw - 2rem)); margin-top: min(14vh, 120px); overflow: hidden; }
    .busca { display: flex; align-items: center; gap: 0.75rem; padding: 0 0.5rem 0 1.1rem; border-bottom: 1px solid var(--linha); color: var(--tinta-2); }
    input { flex: 1; min-width: 0; height: 58px; border: 0; outline: 0; background: none; color: var(--tinta); font-size: 1.05rem; }
    .fechar { display: grid; place-items: center; width: 44px; height: 44px; border: 0; background: none; color: inherit; }
    ul { max-height: min(400px, 55vh); overflow-y: auto; padding: 0.5rem; }
    .grupo { padding: 0.6rem 0.7rem 0.25rem; color: var(--tinta-2); font-size: 0.8rem; font-weight: 600; }
    [role='option'] { display: flex; align-items: center; gap: 0.75rem; min-height: 46px; padding: 0.3rem 0.7rem; border-radius: 10px; cursor: pointer; }
    [role='option'][aria-selected='true'] { background: var(--primaria-suave); }
    [role='option'] span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    app-icone { color: var(--tinta-2); }
    small { color: var(--tinta-2); white-space: nowrap; }
  `,
})
export class PaletaComandos {
  protected readonly dialogos = inject(DialogosService);
  private readonly router = inject(Router);
  private readonly store = inject(BancoStore);
  private readonly sessao = inject(SessaoService);
  private readonly preferencias = inject(PreferenciasService);
  private readonly dialogo = viewChild.required<ElementRef<HTMLDialogElement>>('d');
  private readonly lista = viewChild.required<ElementRef<HTMLElement>>('lista');

  protected readonly termo = signal('');
  protected readonly ativo = signal(0);

  private readonly comandos = computed<Comando[]>(() => {
    const ir = (url: string) => () => void this.router.navigateByUrl(url);
    const preferencias: Comando[] = [
      { id: 'tema', grupo: 'Ações', nome: this.preferencias.tema() === 'escuro' ? 'Usar tema claro' : 'Usar tema escuro', icone: this.preferencias.tema() === 'escuro' ? 'sol' : 'lua', executar: () => void this.preferencias.alternarTema() },
      { id: 'ocultar', grupo: 'Ações', nome: this.preferencias.valoresOcultos() ? 'Mostrar valores' : 'Ocultar valores', icone: 'olho', executar: () => this.preferencias.alternarValores() },
      { id: 'sair', grupo: 'Ações', nome: 'Sair', icone: 'sair', executar: () => this.sessao.sair() },
    ];
    if (this.sessao.admin()) {
      return [...preferencias, { id: 'admin', grupo: 'Páginas', nome: 'Administração', icone: 'escudo', executar: ir('/admin') }, { id: 'perfil', grupo: 'Páginas', nome: 'Perfil e segurança', icone: 'pessoa', executar: ir('/perfil') }];
    }
    const conta = this.store.numeroSelecionado() ?? '';
    return [
      { id: 'pix', grupo: 'Ações', nome: 'Enviar Pix ou transferência', icone: 'enviar', executar: ir('/transferir') },
      { id: 'depositar', grupo: 'Ações', nome: 'Depositar', icone: 'mais', executar: () => this.dialogos.operacao.set('deposito') },
      { id: 'sacar', grupo: 'Ações', nome: 'Sacar', icone: 'menos', executar: () => this.dialogos.operacao.set('saque') },
      ...preferencias,
      { id: 'painel', grupo: 'Páginas', nome: 'Painel', icone: 'painel', executar: ir('/painel') },
      { id: 'extrato', grupo: 'Páginas', nome: 'Extrato', icone: 'extrato', executar: ir('/extrato') },
      { id: 'contas', grupo: 'Páginas', nome: 'Contas', icone: 'contas', executar: ir('/contas') },
      { id: 'perfil', grupo: 'Páginas', nome: 'Perfil e segurança', icone: 'pessoa', executar: ir('/perfil') },
      ...this.store.contas().map((c): Comando => ({
        id: `conta-${c.id}`, grupo: 'Contas', nome: `${NOME_CONTA[c.tipoConta]} ${c.numeroConta}`, icone: 'contas',
        executar: () => { this.store.selecionar(c.numeroConta); void this.router.navigateByUrl('/painel'); },
      })),
      ...this.store.transacoes().map((t): Comando => ({
        id: `t-${t.id}`, grupo: 'Transações', nome: `${contraparte(t, conta)}${t.descricao ? ', ' + t.descricao : ''}`,
        detalhe: `${this.preferencias.valoresOcultos() ? 'R$ ••••' : emReais(t.valor)}  ${new Date(t.dataTransacao).toLocaleDateString('pt-BR')}`,
        icone: 'extrato', executar: () => this.dialogos.comprovante.set(t),
      })),
    ];
  });

  protected readonly visiveis = computed(() => {
    const palavras = normalizar(this.termo()).split(/\s+/).filter(Boolean);
    if (!palavras.length) {
      return this.comandos().filter((c) => c.grupo !== 'Transações');
    }
    return this.comandos()
      .filter((c) => {
        const alvo = normalizar(`${c.nome} ${c.detalhe ?? ''}`);
        return palavras.every((p) => alvo.includes(p));
      })
      .slice(0, 30);
  });

  protected buscar(e: Event) {
    this.termo.set((e.target as HTMLInputElement).value);
    this.ativo.set(0);
  }

  protected teclar(e: KeyboardEvent) {
    const n = this.visiveis().length;
    if (!n) {
      return;
    }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      this.ativo.update((i) => (i + (e.key === 'ArrowDown' ? 1 : n - 1)) % n);
      this.lista().nativeElement.querySelector(`#cmd-${this.ativo()}`)?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'INPUT') {
      e.preventDefault();
      this.executar(this.visiveis()[this.ativo()]);
    }
  }

  protected executar(c: Comando) {
    this.dialogo().nativeElement.close();
    c.executar();
  }
}
