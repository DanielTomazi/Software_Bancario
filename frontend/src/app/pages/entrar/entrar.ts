import { Component, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { catchError, firstValueFrom, of } from 'rxjs';
import { ApiService, mensagemDeErro } from '../../core/api.service';
import { formatarCpf, somenteDigitos } from '../../core/formato';
import { SessaoService } from '../../core/sessao.service';
import { Guilhoche } from '../../shared/guilhoche';
import { Icone } from '../../shared/icone';
import { Marca } from '../../shared/marca';

@Component({
  selector: 'app-entrar',
  imports: [ReactiveFormsModule, Guilhoche, Icone, Marca],
  templateUrl: './entrar.html',
  styleUrl: './entrar.scss',
})
export class Entrar {
  private readonly api = inject(ApiService);
  private readonly sessao = inject(SessaoService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  /** A API informa quais acessos fictícios existem. Em produção, a lista vem vazia. */
  protected readonly demonstracao = toSignal(this.api.acessosDeDemonstracao().pipe(catchError(() => of([]))), { initialValue: [] });
  protected readonly modo = signal<'entrar' | 'cadastrar'>('entrar');
  protected readonly erro = signal('');
  protected readonly enviando = signal(false);
  protected readonly senhaVisivel = signal(false);

  protected readonly login = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    senha: ['', Validators.required],
  });

  protected readonly cadastro = this.fb.group({
    nome: ['', [Validators.required, Validators.minLength(3)]],
    cpf: ['', [Validators.required, Validators.pattern(/^\d{3}\.\d{3}\.\d{3}-\d{2}$/)]],
    email: ['', [Validators.required, Validators.email]],
    senha: ['', [Validators.required, Validators.minLength(6)]],
  });

  protected trocarModo(modo: 'entrar' | 'cadastrar') {
    this.modo.set(modo);
    this.erro.set('');
  }

  protected usarDemonstracao(email: string, senha: string) {
    this.trocarModo('entrar');
    this.login.setValue({ email, senha });
    this.entrar();
  }

  protected mascararCpf() {
    const campo = this.cadastro.controls.cpf;
    campo.setValue(formatarCpf(somenteDigitos(campo.value).slice(0, 11)));
  }

  protected entrar() {
    this.login.markAllAsTouched();
    if (this.login.valid) {
      const { email, senha } = this.login.getRawValue();
      this.executar(() => this.sessao.entrar(email, senha));
    }
  }

  protected cadastrar() {
    this.cadastro.markAllAsTouched();
    if (this.cadastro.valid) {
      const dados = this.cadastro.getRawValue();
      this.executar(async () => {
        await firstValueFrom(this.api.cadastrar({ ...dados, cpf: somenteDigitos(dados.cpf) }));
        await this.sessao.entrar(dados.email, dados.senha);
      });
    }
  }

  private async executar(acao: () => Promise<unknown>) {
    this.enviando.set(true);
    this.erro.set('');
    try {
      await acao();
      await this.router.navigateByUrl(this.sessao.inicio());
    } catch (e) {
      this.erro.set(mensagemDeErro(e));
    } finally {
      this.enviando.set(false);
    }
  }
}
