import { contraparte, diasAtras, divisoesDoEixo, maioresDestinos, saldoPorDia } from './analise';
import { dataLocalIso } from './formato';
import { Transacao } from './modelos';

const CONTA = '1';
let id = 0;
const transacao = (dados: Partial<Transacao>, dias = 0): Transacao => ({
  id: ++id, tipoTransacao: 'PIX', valor: 10, sucesso: true, dataTransacao: dataLocalIso(diasAtras(dias)),
  numeroContaOrigem: CONTA, numeroContaDestino: '2', nomeOrigem: 'Ana', nomeDestino: 'Bia', ...dados,
});

describe('saldoPorDia', () => {
  it('reconstrói o saldo de trás para a frente e ignora operações recusadas', () => {
    const lista = [
      transacao({ valor: 0.1 }),
      transacao({ valor: 500, sucesso: false }),
      transacao({ valor: 50, numeroContaOrigem: '2', numeroContaDestino: CONTA }, 1),
    ];
    expect(saldoPorDia(100, lista, CONTA, 3).map((p) => p.saldo)).toEqual([50.1, 100.1, 100]);
  });
});

describe('maioresDestinos', () => {
  it('soma por pessoa, em ordem decrescente, sem contar entradas', () => {
    const lista = [
      transacao({ valor: 5 }),
      transacao({ valor: 30, nomeDestino: 'Caio' }),
      transacao({ valor: 7 }),
      transacao({ valor: 99, numeroContaOrigem: '2', numeroContaDestino: CONTA }),
    ];
    expect(maioresDestinos(lista, CONTA)).toEqual([
      { nome: 'Caio', total: 30, quantidade: 1 },
      { nome: 'Bia', total: 12, quantidade: 2 },
    ]);
  });
});

describe('contraparte', () => {
  it('identifica transferências entre contas da mesma pessoa', () => {
    expect(contraparte(transacao({ nomeDestino: 'Ana' }), CONTA)).toBe('Sua conta 2');
  });
});

describe('divisoesDoEixo', () => {
  it('usa passos redondos e cobre o valor máximo', () => {
    expect(divisoesDoEixo(26_700)).toEqual([0, 10_000, 20_000, 30_000]);
    expect(divisoesDoEixo(0)).toEqual([0, 1]);
  });
});
