import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';

type Tema = 'claro' | 'escuro';

const ler = (chave: string) => {
  try {
    return localStorage.getItem(chave);
  } catch {
    return null;
  }
};

/** Tema e modo discreto, lembrados neste navegador. */
@Injectable({ providedIn: 'root' })
export class PreferenciasService {
  private readonly documento = inject(DOCUMENT);

  readonly tema = signal<Tema>(
    (ler('lastro.tema') as Tema | null) ??
      (matchMedia('(prefers-color-scheme: dark)').matches ? 'escuro' : 'claro'),
  );
  readonly valoresOcultos = signal(ler('lastro.oculto') === 'sim');

  constructor() {
    this.aplicarTema(this.tema());
    effect(() => localStorage.setItem('lastro.oculto', this.valoresOcultos() ? 'sim' : 'nao'));
  }

  alternarValores() {
    this.valoresOcultos.update((v) => !v);
  }

  /** O novo tema se expande em círculo a partir do ponto clicado, quando o navegador permite. */
  async alternarTema(origem?: { x: number; y: number }) {
    const novo: Tema = this.tema() === 'escuro' ? 'claro' : 'escuro';
    const raiz = this.documento.documentElement;
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (!this.documento.startViewTransition || semMovimento) {
      this.aplicarTema(novo);
      return;
    }

    const x = origem?.x ?? innerWidth / 2;
    const y = origem?.y ?? 0;
    const raio = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));

    // Uma troca de página ainda em andamento termina antes, para as duas animações não se atropelarem.
    await this.documento.activeViewTransition?.finished.catch(() => undefined);

    raiz.classList.add('trocando-tema');
    try {
      const transicao = this.documento.startViewTransition(() => this.aplicarTema(novo));
      await transicao.ready;
      raiz.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${raio}px at ${x}px ${y}px)`] },
        { duration: 480, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' },
      );
      await transicao.finished;
    } catch {
      // Animação interrompida pelo navegador. O tema já foi aplicado, então não há o que desfazer.
    } finally {
      raiz.classList.remove('trocando-tema');
    }
  }

  private aplicarTema(tema: Tema) {
    this.documento.documentElement.dataset['tema'] = tema;
    localStorage.setItem('lastro.tema', tema);
    this.tema.set(tema);
  }
}
