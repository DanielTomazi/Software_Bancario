import { Auditoria } from './modelos';

const TEXTOS: Record<string, string> = {
  LOGIN: 'Entrada na conta',
  LOGIN_FALHOU: 'Tentativa de entrada com senha incorreta',
  CADASTRO: 'Cadastro criado',
  SENHA_ALTERADA: 'Senha alterada',
  DADOS_ATUALIZADOS: 'Dados cadastrais atualizados',
  USUARIO_DESATIVADO: 'Acesso desativado',
  CONTA_ABERTA: 'Conta aberta',
  CONTA_ENCERRADA: 'Conta encerrada',
  DEPOSITO: 'Depósito',
  SAQUE: 'Saque',
  SAQUE_RECUSADO: 'Saque recusado',
  TRANSFERENCIA: 'Transferência enviada',
  TRANSFERENCIA_RECUSADO: 'Transferência recusada',
  PIX: 'Pix enviado',
  PIX_RECUSADO: 'Pix recusado',
};

export const textoDaAcao = (a: Auditoria) => TEXTOS[a.acao] ?? a.acao;
export const ehAlerta = (a: Auditoria) => a.acao.endsWith('_RECUSADO') || a.acao === 'LOGIN_FALHOU';
