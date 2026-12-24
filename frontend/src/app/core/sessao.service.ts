import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ApiService } from './api.service';
import { Sessao, Usuario } from './modelos';

const CHAVE = 'lastro.sessao';

@Injectable({ providedIn: 'root' })
export class SessaoService {
  private readonly api = inject(ApiService);
  private readonly router = inject(Router);
  private readonly sessao = signal<Sessao | null>(this.restaurar());

  readonly usuario = computed(() => this.sessao()?.usuario ?? null);
  readonly token = computed(() => this.sessao()?.token ?? null);
  readonly autenticado = computed(() => this.sessao() !== null);
  readonly admin = computed(() => this.usuario()?.papel === 'ADMIN');
  readonly inicio = computed(() => (this.admin() ? '/admin' : '/painel'));

  async entrar(email: string, senha: string) {
    this.guardar(await firstValueFrom(this.api.entrar(email, senha)));
  }

  atualizarUsuario(usuario: Usuario) {
    const atual = this.sessao();
    if (atual) {
      this.guardar({ ...atual, usuario });
    }
  }

  sair() {
    sessionStorage.removeItem(CHAVE);
    this.sessao.set(null);
    this.router.navigateByUrl('/entrar');
  }

  private guardar(sessao: Sessao) {
    sessionStorage.setItem(CHAVE, JSON.stringify(sessao));
    this.sessao.set(sessao);
  }

  /** A sessão dura até o token expirar ou a aba ser fechada. */
  private restaurar(): Sessao | null {
    try {
      const sessao = JSON.parse(sessionStorage.getItem(CHAVE) ?? 'null') as Sessao | null;
      return sessao && new Date(sessao.expiraEm) > new Date() ? sessao : null;
    } catch {
      return null;
    }
  }
}
