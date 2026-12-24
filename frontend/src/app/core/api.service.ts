import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { dataLocalIso } from './formato';
import {
  AcessoDemonstracao, Auditoria, Conta, Destinatario, Operacao, Pagina, Sessao, TipoConta, Transacao, Transferencia, Usuario,
} from './modelos';

/** Único ponto de contato com a API Java. */
@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);

  entrar(email: string, senha: string) {
    return this.http.post<Sessao>('/api/auth/login', { email, senha });
  }

  acessosDeDemonstracao() {
    return this.http.get<AcessoDemonstracao[]>('/api/auth/demonstracao');
  }

  usuarioAtual() {
    return this.http.get<Usuario>('/api/auth/me');
  }

  cadastrar(dados: { nome: string; cpf: string; email: string; senha: string }) {
    return this.http.post<Usuario>('/api/usuarios', dados);
  }

  atualizarUsuario(id: number, dados: { nome: string; cpf: string; email: string; senha?: string; senhaAtual?: string }) {
    return this.http.put<Usuario>(`/api/usuarios/${id}`, dados);
  }

  listarUsuarios() {
    return this.http.get<Usuario[]>('/api/usuarios');
  }

  desativarUsuario(id: number) {
    return this.http.delete<void>(`/api/usuarios/${id}`);
  }

  listarContas(usuarioId: number) {
    return this.http.get<Conta[]>(`/api/contas/usuario/${usuarioId}`);
  }

  abrirConta(usuarioId: number, tipoConta: TipoConta) {
    return this.http.post<Conta>('/api/contas', { usuarioId, tipoConta, agencia: '0001' });
  }

  encerrarConta(id: number) {
    return this.http.delete<void>(`/api/contas/${id}`);
  }

  localizarDestinatario(chave: string) {
    return this.http.get<Destinatario>('/api/contas/destinatario', { params: { chave } });
  }

  depositar(dados: Operacao) {
    return this.http.post<Transacao>('/api/transacoes/deposito', dados);
  }

  sacar(dados: Operacao) {
    return this.http.post<Transacao>('/api/transacoes/saque', dados);
  }

  transferir(dados: Transferencia) {
    return this.http.post<Transacao>('/api/transacoes/transferencia', dados);
  }

  enviarPix(dados: Transferencia) {
    return this.http.post<Transacao>('/api/transacoes/pix', dados);
  }

  transacoesPorPeriodo(numeroConta: string, inicio: Date, fim: Date) {
    return this.http.get<Transacao[]>(`/api/transacoes/periodo/${numeroConta}`, {
      params: { dataInicio: dataLocalIso(inicio), dataFim: dataLocalIso(fim) },
    });
  }

  transacoesFalhadas() {
    return this.http.get<Transacao[]>('/api/transacoes/falhadas');
  }

  minhaAtividade(page = 0, size = 30) {
    return this.http.get<Pagina<Auditoria>>('/api/auditoria/minhas', { params: { page, size } });
  }

  auditoria(page = 0, size = 50) {
    return this.http.get<Pagina<Auditoria>>('/api/auditoria', { params: { page, size } });
  }
}

/** Traduz qualquer falha HTTP em uma frase que o cliente entende. */
export function mensagemDeErro(erro: unknown): string {
  if (erro instanceof HttpErrorResponse) {
    const validacoes = erro.error?.validationErrors as Record<string, string> | undefined;
    if (validacoes) {
      return Object.values(validacoes).join('. ');
    }
    if (erro.error?.message) {
      return erro.error.message;
    }
    if (erro.status === 0 || erro.status >= 502) {
      return 'Não foi possível falar com o servidor. Confira se a API está ligada e tente de novo.';
    }
  }
  return 'Algo deu errado. Tente de novo em instantes.';
}
