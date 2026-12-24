import { Injectable, signal } from '@angular/core';

export interface Aviso {
  id: number;
  tipo: 'sucesso' | 'erro' | 'entrada';
  texto: string;
}

@Injectable({ providedIn: 'root' })
export class AvisosService {
  private proximo = 1;
  readonly lista = signal<Aviso[]>([]);

  mostrar(texto: string, tipo: Aviso['tipo'] = 'sucesso') {
    const id = this.proximo++;
    this.lista.update((l) => [...l.slice(-2), { id, tipo, texto }]);
    setTimeout(() => this.fechar(id), 6000);
  }

  fechar(id: number) {
    this.lista.update((l) => l.filter((a) => a.id !== id));
  }
}
