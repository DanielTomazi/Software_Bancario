import { DatePipe } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { ApiService, mensagemDeErro } from '../../core/api.service';
import { ehAlerta, textoDaAcao } from '../../core/auditoria-textos';
import { AvisosService } from '../../core/avisos.service';
import { formatarCpf } from '../../core/formato';
import { Auditoria } from '../../core/modelos';
import { SessaoService } from '../../core/sessao.service';
import { Icone } from '../../shared/icone';

@Component({
  selector: 'app-perfil',
  imports: [DatePipe, ReactiveFormsModule, Icone],
  templateUrl: './perfil.html',
  styleUrl: './perfil.scss',
})
export class Perfil {
  private readonly api = inject(ApiService);
  private readonly avisos = inject(AvisosService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly sessao = inject(SessaoService);

  protected readonly formatarCpf = formatarCpf;
  protected readonly textoDaAcao = textoDaAcao;
  protected readonly ehAlerta = ehAlerta;
  protected readonly atividade = signal<Auditoria[]>([]);
  protected readonly erroAtividade = signal('');
  protected readonly salvando = signal(false);
  protected readonly erroDados = signal('');
  protected readonly erroSenha = signal('');

  protected readonly dados = this.fb.group({
    nome: [this.sessao.usuario()?.nome ?? '', [Validators.required, Validators.minLength(3)]],
    email: [this.sessao.usuario()?.email ?? '', [Validators.required, Validators.email]],
  });

  protected readonly senha = this.fb.group({
    senhaAtual: ['', Validators.required],
    senha: ['', [Validators.required, Validators.minLength(6)]],
  });

  constructor() {
    void this.carregarAtividade();
  }

  protected async salvarDados() {
    this.dados.markAllAsTouched();
    if (this.dados.valid && (await this.salvar({}, this.erroDados))) {
      this.avisos.mostrar('Dados atualizados');
    }
  }

  protected async trocarSenha() {
    this.senha.markAllAsTouched();
    if (this.senha.valid && (await this.salvar(this.senha.getRawValue(), this.erroSenha))) {
      this.senha.reset();
      this.avisos.mostrar('Senha alterada');
    }
  }

  private async salvar(senhas: { senha?: string; senhaAtual?: string }, erro: { set(v: string): void }) {
    const usuario = this.sessao.usuario()!;
    // Ao trocar só a senha, edições não salvas nos dados ficam de fora.
    const base = senhas.senha ? { nome: usuario.nome, email: usuario.email } : this.dados.getRawValue();
    this.salvando.set(true);
    erro.set('');
    try {
      this.sessao.atualizarUsuario(await firstValueFrom(this.api.atualizarUsuario(usuario.id, { ...base, cpf: usuario.cpf, ...senhas })));
      void this.carregarAtividade();
      return true;
    } catch (e) {
      erro.set(mensagemDeErro(e));
      return false;
    } finally {
      this.salvando.set(false);
    }
  }

  private async carregarAtividade() {
    try {
      this.atividade.set((await firstValueFrom(this.api.minhaAtividade())).content);
      this.erroAtividade.set('');
    } catch (e) {
      this.erroAtividade.set(mensagemDeErro(e));
    }
  }
}
