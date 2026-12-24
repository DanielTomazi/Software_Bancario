import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { DialogosService } from '../core/dialogos.service';
import { BancoStore } from '../core/banco.store';
import { iniciais } from '../core/formato';
import { PreferenciasService } from '../core/preferencias.service';
import { SessaoService } from '../core/sessao.service';
import { TempoRealService } from '../core/tempo-real.service';
import { Avisos } from '../shared/avisos';
import { Comprovante } from '../shared/comprovante';
import { Icone, NomeIcone } from '../shared/icone';
import { Marca } from '../shared/marca';
import { Operacao } from '../shared/operacao';
import { PaletaComandos } from '../shared/paleta-comandos';

interface ItemMenu {
  rota: string;
  nome: string;
  icone: NomeIcone;
}

@Component({
  selector: 'app-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Avisos, Comprovante, Icone, Marca, Operacao, PaletaComandos],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
  host: { '(document:keydown)': 'atalho($event)' },
})
export class Shell {
  protected readonly sessao = inject(SessaoService);
  protected readonly preferencias = inject(PreferenciasService);
  protected readonly dialogos = inject(DialogosService);
  protected readonly tempoReal = inject(TempoRealService);
  protected readonly atalhoTexto = navigator.userAgent.includes('Mac') ? '⌘ K' : 'Ctrl K';
  protected readonly iniciais = computed(() => iniciais(this.sessao.usuario()?.nome ?? 'L'));

  protected readonly menu = computed<ItemMenu[]>(() =>
    this.sessao.admin()
      ? [
          { rota: '/admin', nome: 'Administração', icone: 'escudo' },
          { rota: '/perfil', nome: 'Perfil', icone: 'pessoa' },
        ]
      : [
          { rota: '/painel', nome: 'Painel', icone: 'painel' },
          { rota: '/extrato', nome: 'Extrato', icone: 'extrato' },
          { rota: '/transferir', nome: 'Transferir', icone: 'enviar' },
          { rota: '/contas', nome: 'Contas', icone: 'contas' },
          { rota: '/perfil', nome: 'Perfil', icone: 'pessoa' },
        ],
  );

  constructor() {
    // Mantém o estado e a conexão em tempo real vivos em todas as páginas.
    inject(BancoStore);
  }

  protected atalho(e: KeyboardEvent) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (!document.querySelector('dialog[open]')) {
        this.dialogos.paleta.set(true);
      }
    }
  }

  protected trocarTema(e: MouseEvent) {
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    void this.preferencias.alternarTema({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
  }
}
