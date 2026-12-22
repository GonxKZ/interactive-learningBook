import { describe, expect, it } from 'vitest';
import { leerOrden } from './orden.ts';

describe('leer una línea del intérprete', () => {
  it('separa las órdenes de una tubería y sus palabras', () => {
    expect(leerOrden('ls | wc -l')).toEqual({
      valida: true,
      ordenes: [
        { palabras: ['ls'], entrada: null, salida: null },
        { palabras: ['wc', '-l'], entrada: null, salida: null },
      ],
    });
  });

  it('aparta las redirecciones de los argumentos, estén donde estén', () => {
    expect(leerOrden('sort < a.txt | uniq > b.txt')).toEqual({
      valida: true,
      ordenes: [
        { palabras: ['sort'], entrada: 'a.txt', salida: null },
        { palabras: ['uniq'], entrada: null, salida: 'b.txt' },
      ],
    });
    expect(leerOrden('>b.txt ls')).toEqual({
      valida: true,
      ordenes: [{ palabras: ['ls'], entrada: null, salida: 'b.txt' }],
    });
  });

  it.each([
    ['', 'No hay ninguna orden escrita.'],
    ['   ', 'No hay ninguna orden escrita.'],
    ['ls |', 'Falta una orden a un lado de `|`.'],
    ['| ls', 'Falta una orden a un lado de `|`.'],
    ['ls >', 'Falta el nombre del archivo detrás de `>`.'],
    ['ls > | wc', 'Falta el nombre del archivo detrás de `>`.'],
    ['sort <', 'Falta el nombre del archivo detrás de `<`.'],
    ['> a.txt', 'Hay una redirección sin ninguna orden que la use.'],
    ['a | b | c | d | e', 'Este instrumento sigue como mucho cuatro órdenes a la vez.'],
    ['ls & ls', 'Este instrumento no sabe qué hacer con `&`.'],
    ['ls ; ls', 'Este instrumento no sabe qué hacer con `;`.'],
    ['ls >> a', 'Este instrumento no sabe qué hacer con `>>`.'],
  ])('explica por qué no puede con «%s»', (texto, motivo) => {
    expect(leerOrden(texto)).toEqual({ valida: false, motivo });
  });
});
