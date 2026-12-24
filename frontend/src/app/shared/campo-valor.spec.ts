import { TestBed } from '@angular/core/testing';
import { CampoValor } from './campo-valor';

describe('CampoValor', () => {
  it('acrescenta dígitos depois dos centavos mesmo com o cursor no começo', async () => {
    const tela = TestBed.createComponent(CampoValor);
    await tela.whenStable();
    const campo = tela.nativeElement.querySelector('input') as HTMLInputElement;

    for (const digito of '15000') {
      campo.setSelectionRange(0, 0);
      campo.dispatchEvent(new InputEvent('beforeinput', { data: digito, inputType: 'insertText', cancelable: true }));
    }

    expect(tela.componentInstance.valor()).toBe(150);
    expect(campo.value).toBe('150,00');
  });
});
