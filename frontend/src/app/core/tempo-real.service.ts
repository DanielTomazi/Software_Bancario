import { Injectable, signal } from '@angular/core';
import { Movimentacao } from './modelos';

/**
 * Lê o fluxo de Server-Sent Events da API. Usa fetch em vez de EventSource
 * porque EventSource não permite enviar o token no cabeçalho.
 */
@Injectable({ providedIn: 'root' })
export class TempoRealService {
  readonly conectado = signal(false);

  acompanhar(token: string, aoMovimentar: (m: Movimentacao) => void): () => void {
    const controle = new AbortController();
    void this.manter(token, aoMovimentar, controle.signal);
    return () => controle.abort();
  }

  private async manter(token: string, aoMovimentar: (m: Movimentacao) => void, sinal: AbortSignal) {
    let espera = 1000;
    while (!sinal.aborted) {
      try {
        const resposta = await fetch('/api/notificacoes/stream', {
          headers: { Authorization: `Bearer ${token}`, Accept: 'text/event-stream' },
          signal: sinal,
        });
        if (resposta.status === 401) {
          break;
        }
        if (resposta.ok && resposta.body) {
          this.conectado.set(true);
          espera = 1000;
          await this.ler(resposta.body, aoMovimentar);
        }
      } catch {
        // Queda de rede: tenta de novo abaixo, com intervalo crescente.
      }
      this.conectado.set(false);
      if (!sinal.aborted) {
        await new Promise((r) => setTimeout(r, espera));
        espera = Math.min(espera * 2, 30_000);
      }
    }
  }

  private async ler(corpo: ReadableStream<Uint8Array>, aoMovimentar: (m: Movimentacao) => void) {
    const leitor = corpo.getReader();
    const decodificador = new TextDecoder();
    let pendente = '';
    for (;;) {
      const { done, value } = await leitor.read();
      if (done) {
        return;
      }
      pendente += decodificador.decode(value, { stream: true });
      const blocos = pendente.split('\n\n');
      pendente = blocos.pop()!;
      for (const bloco of blocos) {
        const linhas = bloco.split('\n');
        const nome = linhas.find((l) => l.startsWith('event:'))?.slice(6).trim();
        const dados = linhas.filter((l) => l.startsWith('data:')).map((l) => l.slice(5)).join('\n');
        if (nome === 'movimentacao') {
          aoMovimentar(JSON.parse(dados) as Movimentacao);
        }
      }
    }
  }
}
