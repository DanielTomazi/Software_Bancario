import { Component, computed, input } from '@angular/core';

const TRACOS = {
  painel: 'M4 13h7V4H4zM13 20h7v-9h-7zM13 4v4h7V4zM4 20h7v-4H4z',
  enviar: 'M4 12 20 4l-5 16-3.5-6.5zM11.500 13.500 20 4',
  extrato: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  contas: 'M3 7h18v12H3zM3 11h18M7 15h4',
  pessoa: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4.500 20c1-4 4-5.500 7.500-5.500s6.500 1.500 7.500 5.500',
  escudo: 'M12 3l8 3v6c0 4.500-3.200 7.600-8 9-4.800-1.400-8-4.500-8-9V6zM8.500 12l2.500 2.500 4.500-5',
  sair: 'M14 4H5v16h9M10 12h11M17 8l4 4-4 4',
  olho: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  olhoFechado: 'M3 3l18 18M6.500 7.200C4 9 2.500 12 2.500 12S6 18.500 12 18.500c1.800 0 3.300-.6 4.600-1.400M10 5.700c.6-.1 1.300-.2 2-.2 6 0 9.500 6.500 9.500 6.500s-.8 1.500-2.300 3.100',
  sol: 'M12 16.500a4.500 4.500 0 1 0 0-9 4.500 4.500 0 0 0 0 9zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.400 1.400M17.600 17.600 19 19M5 19l1.400-1.400M17.600 6.400 19 5',
  lua: 'M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z',
  busca: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  entrada: 'M17 7 7 17M7 9v8h8',
  saida: 'M7 17 17 7M9 7h8v8',
  mais: 'M12 5v14M5 12h14',
  menos: 'M5 12h14',
  fechar: 'M6 6l12 12M18 6 6 18',
  copiar: 'M9 9h11v11H9zM15 9V4H4v11h5',
  baixar: 'M12 4v11M7 11l5 5 5-5M5 20h14',
  imprimir: 'M7 9V4h10v5M7 17H4V9h16v8h-3M7 14h10v6H7z',
  compartilhar: 'M12 15V4M8 7l4-4 4 4M5 12v8h14v-8',
  certo: 'M5 12.500l4.500 4.500L19 7',
  alerta: 'M12 4 2.500 20h19zM12 10v4M12 17v.5',
  setaDireita: 'M5 12h14M13 6l6 6-6 6',
  setaEsquerda: 'M19 12H5M11 6l-6 6 6 6',
  arrastar: 'M9 6v.01M15 6v.01M9 12v.01M15 12v.01M9 18v.01M15 18v.01',
  tabela: 'M4 5h16v14H4zM4 10h16M10 10v9',
  girar: 'M4 12a8 8 0 0 1 14-5.300L20 9M20 4v5h-5M20 12a8 8 0 0 1-14 5.300L4 15M4 20v-5h5',
  ajustes: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500v-5M9 19.500v-5',
} as const;

export type NomeIcone = keyof typeof TRACOS;

@Component({
  selector: 'app-icone',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="traco()" /></svg>`,
  styles: `
    :host { display: inline-flex; flex: none; width: 1.25em; height: 1.25em; }
    svg { width: 100%; height: 100%; fill: none; stroke: currentColor; stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round; }
  `,
})
export class Icone {
  readonly nome = input.required<NomeIcone>();
  protected readonly traco = computed(() => TRACOS[this.nome()]);
}
