export type TipoConta = 'CORRENTE' | 'POUPANCA' | 'SALARIO';
export type TipoTransacao = 'DEPOSITO' | 'SAQUE' | 'TRANSFERENCIA' | 'PIX';

export interface Conta {
  id: number;
  numeroConta: string;
  agencia: string;
  tipoConta: TipoConta;
  saldo: number;
  dataCriacao: string;
  ativa: boolean;
  nomeUsuario: string;
}

export interface Usuario {
  id: number;
  nome: string;
  cpf: string;
  email: string;
  dataCriacao: string;
  ativo: boolean;
  papel: 'CLIENTE' | 'ADMIN';
  contas: Conta[];
}

/** Campos nulos não são enviados pela API. */
export interface Transacao {
  id: number;
  tipoTransacao: TipoTransacao;
  valor: number;
  dataTransacao: string;
  descricao?: string;
  numeroContaOrigem?: string;
  numeroContaDestino?: string;
  nomeOrigem?: string;
  nomeDestino?: string;
  sucesso: boolean;
  motivoFalha?: string;
}

export interface Sessao {
  token: string;
  expiraEm: string;
  usuario: Usuario;
}

export interface AcessoDemonstracao {
  rotulo: string;
  email: string;
  senha: string;
}

export interface Destinatario {
  numeroConta: string;
  agencia: string;
  tipoConta: TipoConta;
  nomeTitular: string;
  cpfMascarado: string;
}

export interface Auditoria {
  id: number;
  acao: string;
  entidade: string;
  entidadeId: number;
  usuarioId?: number;
  detalhes?: string;
  dataAcao: string;
  ipOrigem?: string;
}

export interface Pagina<T> {
  content: T[];
  totalElements: number;
  last: boolean;
}

export interface Movimentacao {
  usuarioId: number;
  entrada: boolean;
  transacao: Transacao;
}

export interface Operacao {
  numeroConta: string;
  agencia: string;
  valor: number;
  descricao?: string;
}

export interface Transferencia {
  numeroContaOrigem: string;
  agenciaOrigem: string;
  numeroContaDestino: string;
  agenciaDestino: string;
  valor: number;
  descricao?: string;
}

export const NOME_CONTA: Record<TipoConta, string> = {
  CORRENTE: 'Conta corrente',
  POUPANCA: 'Poupança',
  SALARIO: 'Conta salário',
};

export const NOME_TRANSACAO: Record<TipoTransacao, string> = {
  DEPOSITO: 'Depósito',
  SAQUE: 'Saque',
  TRANSFERENCIA: 'Transferência',
  PIX: 'Pix',
};
