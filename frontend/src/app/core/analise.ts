import { chaveDoDia } from './formato';
import { Transacao } from './modelos';

export interface PontoSaldo {
  data: Date;
  saldo: number;
}

export interface FluxoMes {
  chave: string;
  mes: Date;
  entradas: number;
  saidas: number;
}

export interface Destino {
  nome: string;
  total: number;
  quantidade: number;
}

export const ehEntrada = (t: Transacao, conta: string) => t.numeroContaDestino === conta;

export const diasAtras = (dias: number, base = new Date()) =>
  new Date(base.getFullYear(), base.getMonth(), base.getDate() - dias);

/** Com quem foi a movimentação, do ponto de vista da conta. */
export function contraparte(t: Transacao, conta: string): string {
  if (t.tipoTransacao === 'DEPOSITO') return 'Depósito em conta';
  if (t.tipoTransacao === 'SAQUE') return 'Saque em dinheiro';
  const entrada = ehEntrada(t, conta);
  if (t.nomeOrigem === t.nomeDestino) {
    return `Sua conta ${entrada ? t.numeroContaOrigem : t.numeroContaDestino}`;
  }
  return (entrada ? t.nomeOrigem : t.nomeDestino) ?? '';
}

/** Parte do saldo atual e desfaz as movimentações dia a dia, até o início do período. */
export function saldoPorDia(saldoAtual: number, transacoes: Transacao[], conta: string, dias: number): PontoSaldo[] {
  const variacao = new Map<string, number>();
  for (const t of transacoes) {
    if (t.sucesso) {
      const dia = chaveDoDia(new Date(t.dataTransacao));
      const centavos = Math.round(t.valor * 100) * (ehEntrada(t, conta) ? 1 : -1);
      variacao.set(dia, (variacao.get(dia) ?? 0) + centavos);
    }
  }

  const pontos: PontoSaldo[] = [];
  let saldo = Math.round(saldoAtual * 100);
  for (let i = 0; i < dias; i++) {
    const data = diasAtras(i);
    pontos.push({ data, saldo: saldo / 100 });
    saldo -= variacao.get(chaveDoDia(data)) ?? 0;
  }
  return pontos.reverse();
}

export function fluxoPorMes(transacoes: Transacao[], conta: string, inicio: Date): FluxoMes[] {
  const hoje = new Date();
  const meses = new Map<string, FluxoMes>();
  for (let m = new Date(inicio.getFullYear(), inicio.getMonth(), 1); m <= hoje; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    const chave = chaveDoDia(m).slice(0, 7);
    meses.set(chave, { chave, mes: m, entradas: 0, saidas: 0 });
  }
  for (const t of transacoes) {
    const mes = meses.get(t.dataTransacao.slice(0, 7));
    if (mes && t.sucesso) {
      mes[ehEntrada(t, conta) ? 'entradas' : 'saidas'] += t.valor;
    }
  }
  return [...meses.values()];
}

export function maioresDestinos(transacoes: Transacao[], conta: string, limite = 5): Destino[] {
  const destinos = new Map<string, Destino>();
  for (const t of transacoes) {
    if (t.sucesso && !ehEntrada(t, conta)) {
      const nome = contraparte(t, conta);
      const d = destinos.get(nome) ?? { nome, total: 0, quantidade: 0 };
      d.total += t.valor;
      d.quantidade++;
      destinos.set(nome, d);
    }
  }
  return [...destinos.values()].sort((a, b) => b.total - a.total).slice(0, limite);
}

/** Divisões "redondas" para um eixo que começa em zero. */
export function divisoesDoEixo(maximo: number, quantidade = 4): number[] {
  if (maximo <= 0) return [0, 1];
  const bruto = maximo / quantidade;
  const potencia = 10 ** Math.floor(Math.log10(bruto));
  const passo = [1, 2, 2.5, 5, 10].map((f) => f * potencia).find((p) => p >= bruto)!;
  const divisoes = [0];
  while (divisoes[divisoes.length - 1] < maximo) {
    divisoes.push(divisoes.length * passo);
  }
  return divisoes;
}
