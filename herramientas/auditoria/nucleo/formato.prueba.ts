import { describe, expect, it } from 'vitest';
import { cifra, fragmento, hexadecimal } from './formato.ts';

describe('formato del informe', () => {
  it('las cifras llevan coma decimal y un decimal como mucho', () => {
    expect(cifra(12)).toBe('12');
    expect(cifra(12.46)).toBe('12,5');
    expect(cifra(4.478)).toBe('4,5');
    expect(cifra(0.04)).toBe('0');
    expect(cifra(-3.25)).toBe('-3,3');
    expect(cifra(1234.5)).toBe('1234,5');
  });

  it('las razones de contraste llevan dos decimales, para que 4,48 no parezca 4,5', () => {
    expect(cifra(4.478, 2)).toBe('4,48');
    expect(cifra(21, 2)).toBe('21');
  });

  it('los colores se escriben en hexadecimal', () => {
    expect(hexadecimal({ r: 119, g: 160, b: 255 })).toBe('#77a0ff');
    expect(hexadecimal({ r: 0, g: 7.6, b: 15 })).toBe('#00080f');
  });

  it('un fragmento de texto se resume sin espacios de más y se corta con puntos suspensivos', () => {
    expect(fragmento('  Hola\n   mundo  ')).toBe('Hola mundo');
    expect(fragmento('a'.repeat(50), 10)).toBe(`${'a'.repeat(9)}…`);
    expect(fragmento('a'.repeat(10), 10)).toBe('a'.repeat(10));
  });
});
