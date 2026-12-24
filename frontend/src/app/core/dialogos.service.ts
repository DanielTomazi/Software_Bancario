import { Injectable, signal } from '@angular/core';
import { Transacao } from './modelos';

/** Diálogos globais, abertos por qualquer página ou pela paleta de comandos. */
@Injectable({ providedIn: 'root' })
export class DialogosService {
  readonly paleta = signal(false);
  readonly operacao = signal<'deposito' | 'saque' | null>(null);
  readonly comprovante = signal<Transacao | null>(null);
}
