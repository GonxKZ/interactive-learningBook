import { describe, expect, it } from 'vitest';
import { sinPartirCifras } from './cifras.ts';

const conPunto = (texto: string): string => sinPartirCifras(texto).replaceAll('\u00A0', '·');

describe('un número y su unidad no se separan al final de la línea', () => {
  it.each([
    '% ‰ °C B kB KB MB GB TB KiB MiB GiB TiB PiB EiB kbit Mbit Gbit MT GT',
    'Hz kHz MHz GHz THz s ms µs ns ps fs min h m km cm mm µm nm mm² cm³',
    'g kg mg V mV kV A mA µA nA W mW kW J mJ µJ nJ fF pF nF µF Ω kΩ MΩ',
  ])('%s', (simbolos) => {
    for (const simbolo of simbolos.split(' '))
      expect(conPunto(`Son 20 ${simbolo}.`)).toBe(`Son 20·${simbolo}.`);
  });

  it('vale con decimales, con millares, con una potencia y con el final de una línea del original', () => {
    expect(conPunto('3,4 GHz, 10\u202F000 ms y 10⁻⁹ s, o sea 10³ ns')).toBe(
      '3,4·GHz, 10\u202F000·ms y 10⁻⁹·s, o sea 10³·ns',
    );
    expect(conPunto('un 73\n% más')).toBe('un 73·% más');
  });

  it('una unidad dividida entre otra sigue siendo una unidad', () => {
    expect(conPunto('220 GB/s y 5600 MT/s')).toBe('220·GB/s y 5600·MT/s');
  });

  it('lo que va detrás de un número y no es un símbolo se puede partir', () => {
    for (const texto of ['64 bytes', '3 son', '2 más', '8 horas', '4 Bits', '7 s1', 'los % de']) {
      expect(conPunto(texto)).toBe(texto);
    }
  });

  it('no toca otros espacios ni lo que ya estaba pegado', () => {
    expect(conPunto('un  20 % de  todo')).toBe('un  20·% de  todo');
    expect(sinPartirCifras('20\u00A0% y 20%')).toBe('20\u00A0% y 20%');
  });
});
