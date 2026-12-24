import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService, mensagemDeErro } from '../../core/api.service';
import { ehAlerta, textoDaAcao } from '../../core/auditoria-textos';
import { AvisosService } from '../../core/avisos.service';
import { formatarCpf } from '../../core/formato';
import { Auditoria, NOME_TRANSACAO, Transacao, Usuario } from '../../core/modelos';
import { SessaoService } from '../../core/sessao.service';
import { Icone } from '../../shared/icone';
import { ModalNativo } from '../../shared/modal-nativo';
import { Valor } from '../../shared/valor';

type Aba = 'usuarios' | 'recusadas' | 'auditoria';

@Component({
  selector: 'app-admin',
  imports: [DatePipe, Icone, ModalNativo, Valor],
  templateUrl: './admin.html',
  styleUrl: './admin.scss',
})
export class Admin {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisosService);
  protected readonly sessao = inject(SessaoService);

  protected readonly formatarCpf = formatarCpf;
  protected readonly textoDaAcao = textoDaAcao;
  protected readonly ehAlerta = ehAlerta;
  protected readonly nomesTransacao = NOME_TRANSACAO;
  protected readonly abas: { id: Aba; nome: string }[] = [
    { id: 'usuarios', nome: 'Clientes' },
    { id: 'recusadas', nome: 'Operações recusadas' },
    { id: 'auditoria', nome: 'Auditoria' },
  ];

  protected readonly aba = signal<Aba>('usuarios');
  protected readonly busca = signal('');
  protected readonly usuarios = signal<Usuario[]>([]);
  protected readonly recusadas = signal<Transacao[]>([]);
  protected readonly registros = signal<Auditoria[]>([]);
  protected readonly erro = signal('');
  protected readonly carregando = signal(true);
  protected readonly desativando = signal<Usuario | null>(null);

  protected readonly clientes = computed(() =>
    this.usuarios()
      .filter((u) => u.papel === 'CLIENTE')
      .map((u) => {
        const ativas = u.contas.filter((c) => c.ativa);
        return { ...u, quantidade: ativas.length, saldo: ativas.reduce((s, c) => s + Math.round(c.saldo * 100), 0) / 100 };
      }),
  );
  protected readonly filtrados = computed(() => {
    const termo = this.busca().trim().toLowerCase();
    return this.clientes().filter((u) => !termo || `${u.nome} ${u.email} ${u.cpf}`.toLowerCase().includes(termo));
  });
  protected readonly custodia = computed(() => this.clientes().reduce((s, u) => s + Math.round(u.saldo * 100), 0) / 100);
  protected readonly totalContas = computed(() => this.clientes().reduce((s, u) => s + u.quantidade, 0));

  constructor() {
    void this.carregar();
  }

  protected async carregar() {
    this.carregando.set(true);
    this.erro.set('');
    try {
      const [usuarios, recusadas, auditoria] = await Promise.all([
        firstValueFrom(this.api.listarUsuarios()),
        firstValueFrom(this.api.transacoesFalhadas()),
        firstValueFrom(this.api.auditoria()),
      ]);
      this.usuarios.set(usuarios);
      this.recusadas.set(recusadas);
      this.registros.set(auditoria.content);
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.carregando.set(false);
    }
  }

  protected navegarAbas(e: KeyboardEvent) {
    const passo = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (passo) {
      e.preventDefault();
      const i = this.abas.findIndex((a) => a.id === this.aba());
      const nova = this.abas[(i + passo + this.abas.length) % this.abas.length];
      this.aba.set(nova.id);
      document.getElementById(`aba-${nova.id}`)?.focus();
    }
  }

  protected nomeDoUsuario(id?: number) {
    return this.usuarios().find((u) => u.id === id)?.nome ?? (id ? `Usuário ${id}` : 'Sistema');
  }

  protected async desativar(usuario: Usuario, dialogo: HTMLDialogElement) {
    try {
      await firstValueFrom(this.api.desativarUsuario(usuario.id));
      this.avisos.mostrar(`Acesso de ${usuario.nome} desativado`);
      await this.carregar();
    } catch (e) {
      this.avisos.mostrar(mensagemDeErro(e), 'erro');
    } finally {
      dialogo.close();
    }
  }
}
