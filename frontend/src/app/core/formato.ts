const moeda = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });
const compacto = new Intl.NumberFormat('pt-BR', { notation: 'compact', maximumFractionDigits: 1 });

export const emReais = (valor: number) => moeda.format(valor);
export const emReaisCurto = (valor: number) => compacto.format(valor);

export const iniciais = (nome: string) => {
  const partes = nome.trim().split(/\s+/);
  return (partes[0][0] + (partes.length > 1 ? partes[partes.length - 1][0] : '')).toUpperCase();
};

export const primeiroNome = (nome: string) => nome.trim().split(/\s+/)[0];

export const formatarCpf = (cpf: string) =>
  cpf.replace(/(\d{3})(\d{3})(\d{3})(\d{2})/, '$1.$2.$3-$4');

export const somenteDigitos = (texto: string) => texto.replace(/\D/g, '');

/** Chave do dia no fuso do navegador. A API trabalha com datas sem fuso. */
export const chaveDoDia = (data: Date) =>
  `${data.getFullYear()}-${String(data.getMonth() + 1).padStart(2, '0')}-${String(data.getDate()).padStart(2, '0')}`;

export const dataLocalIso = (data: Date) =>
  `${chaveDoDia(data)}T${data.toTimeString().slice(0, 8)}`;
