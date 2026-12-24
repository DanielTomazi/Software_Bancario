import { Component, ElementRef, afterNextRender, inject, input, viewChild, DestroyRef } from '@angular/core';

const PASSOS = 540;

/**
 * Desenha uma roseta de guilhochê, o padrão de linhas finas impresso em cédulas.
 * A semente define a geometria, então cada conta tem uma gravura só dela.
 */
@Component({
  selector: 'app-guilhoche',
  template: `<canvas #tela aria-hidden="true"></canvas>`,
  styles: `
    :host { display: block; position: absolute; inset: 0; pointer-events: none; }
    canvas { display: block; width: 100%; height: 100%; }
  `,
})
export class Guilhoche {
  readonly semente = input('lastro');
  readonly animado = input(false);
  /** Centro e raio relativos ao menor lado da área. */
  readonly centro = input<[number, number]>([0.5, 0.5]);
  readonly escala = input(0.6);
  readonly espessura = input(0.7);

  private readonly tela = viewChild.required<ElementRef<HTMLCanvasElement>>('tela');
  private readonly destruir = inject(DestroyRef);
  private readonly hospedeiro = inject<ElementRef<HTMLElement>>(ElementRef);

  constructor() {
    afterNextRender(() => this.iniciar());
  }

  private iniciar() {
    const canvas = this.tela().nativeElement;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      return;
    }

    const n = [...this.semente()].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7);
    const petalas = 5 + (n % 6);
    const harmonico = 2 + ((n >>> 4) % 2);
    const camadas = 34;
    const alvo = { x: 0, y: 0 };
    const atual = { x: 0, y: 0 };
    let quadro = 0;
    let visivel = true;

    const desenhar = (tempo: number) => {
      const { clientWidth: l, clientHeight: a } = canvas;
      const dpr = Math.min(devicePixelRatio, 2);
      if (canvas.width !== Math.round(l * dpr) || canvas.height !== Math.round(a * dpr)) {
        canvas.width = Math.round(l * dpr);
        canvas.height = Math.round(a * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, l, a);
      ctx.strokeStyle = getComputedStyle(canvas).color;
      ctx.lineWidth = this.espessura();

      const [cx, cy] = this.centro();
      const raio = Math.max(l, a) * this.escala();
      const giro = tempo / 26000;
      for (let c = 0; c < camadas; c++) {
        const k = c / camadas;
        const base = raio * (0.22 + 0.78 * k);
        // Camadas pares e ímpares giram em sentidos opostos: é o cruzamento que forma a trama.
        const sentido = c % 2 ? 1 : -1;
        const fase = sentido * (k * Math.PI * 1.6 + giro);
        const x0 = l * cx + atual.x * (1 - k) * 26;
        const y0 = a * cy + atual.y * (1 - k) * 26;
        ctx.globalAlpha = 0.35 + 0.65 * (1 - Math.abs(k - 0.5) * 1.6);
        ctx.beginPath();
        for (let i = 0; i <= PASSOS; i++) {
          const t = (i / PASSOS) * Math.PI * 2;
          const r = base * (1 + 0.15 * Math.sin(petalas * t + fase) + 0.05 * Math.cos(harmonico * petalas * t - fase));
          const x = x0 + r * Math.cos(t + giro * 0.4);
          const y = y0 + r * Math.sin(t + giro * 0.4);
          i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    };

    const observador = new ResizeObserver(() => desenhar(performance.now()));
    observador.observe(canvas);
    this.destruir.onDestroy(() => {
      observador.disconnect();
      cancelAnimationFrame(quadro);
    });

    if (!this.animado() || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    const ciclo = (tempo: number) => {
      atual.x += (alvo.x - atual.x) * 0.05;
      atual.y += (alvo.y - atual.y) * 0.05;
      if (visivel) {
        desenhar(tempo);
      }
      quadro = requestAnimationFrame(ciclo);
    };
    const mover = (e: PointerEvent) => {
      const area = this.hospedeiro.nativeElement.getBoundingClientRect();
      alvo.x = ((e.clientX - area.left) / area.width - 0.5) * 2;
      alvo.y = ((e.clientY - area.top) / area.height - 0.5) * 2;
    };
    const visibilidade = new IntersectionObserver(([e]) => (visivel = e.isIntersecting));
    visibilidade.observe(canvas);
    addEventListener('pointermove', mover, { passive: true });
    this.destruir.onDestroy(() => {
      visibilidade.disconnect();
      removeEventListener('pointermove', mover);
    });
    quadro = requestAnimationFrame(ciclo);
  }
}
