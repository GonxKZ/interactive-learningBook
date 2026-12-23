import { describe, expect, it } from 'vitest';
import { columnaTras, piezasDe, tablaDe } from './columnas.ts';

const numeros = (todos: ReadonlySet<number> | undefined): readonly number[] =>
  [...(todos ?? [])].sort((a, b) => a - b);

describe('qué líneas van en la tabla', () => {
  it('ninguna si solo una va en columnas', () => {
    expect(tablaDe(['total  40', 'y ya está'])).toBeNull();
  });

  it('la fila que separa con un espacio también, si tiene un blanco en cada hueco de las demás', () => {
    const lineas = [
      '0.1       3fb999999999999a 0.10000',
      '0.2       3fc999999999999a 0.20000',
      '0.1 + 0.2 3fd3333333333334 0.30000',
    ];
    expect(numeros(tablaDe(lineas)?.filas)).toEqual([0, 1, 2]);
  });

  it('un título que no llega a ningún hueco, no', () => {
    expect(numeros(tablaDe(['mapa', 'libro          a', 'libreta        b'])?.filas)).toEqual([1, 2]);
  });

  it('un renglón vacío entre dos filas, sí; el del final, no', () => {
    expect(numeros(tablaDe(['a  1', '', 'b  2', ''])?.filas)).toEqual([0, 1, 2]);
  });

  it('una raya de adorno no estorba', () => {
    expect(numeros(tablaDe(['uno      1', '----------', 'dos      2'])?.filas)).toEqual([0, 2]);
  });

  it('las líneas que cita un compilador no entran', () => {
    expect(tablaDe(['a  1', 'b  2', 'c  3'], (numero) => numero === 0)).toBeNull();
  });
});

describe('lo que se junta y por dónde se dobla', () => {
  it('se quitan los blancos comunes, menos dos entre columna y columna y todos los del principio', () => {
    const tabla = tablaDe(['  claves             ida      vuelta', '    5000       0.51 ms     72.1 ms']);
    expect(tabla?.huecos).toEqual([
      { desde: 0, hasta: 2, deja: 0 },
      { desde: 8, hasta: 15, deja: 2 },
      // Entre el número y su unidad, que ahí la cabecera también tiene un blanco.
      { desde: 19, hasta: 20, deja: 1 },
      { desde: 24, hasta: 27, deja: 2 },
    ]);
    // Se dobla detrás de «0.51 ms», no entre el número y los milisegundos.
    expect(tabla).toMatchObject({ letras: 28, sobran: 8, dobleces: [18] });
  });

  it('se dobla detrás de cada columna, y no donde coinciden dos palabras', () => {
    const tabla = tablaDe(['nombre       lo que es', 'chip          de verdad']);
    // Entre «lo» y «que» hay un espacio encima de otro, y en dos filas eso no es una columna.
    expect(tabla?.dobleces).toEqual([]);
    expect(tablaDe(['apellido       lo que es', 'chip          de verdad'])?.dobleces).toEqual([9]);
  });

  it('con un solo espacio se dobla si separa columnas, y no un número de su unidad', () => {
    const conUnidad = ['escritura 10 ms', 'lectura   25 ms', 'espera    31 ms', 'borrado   40 ms'];
    expect(tablaDe(conUnidad)?.dobleces).toEqual([10]);
    const pegadas = [
      '0.1       3fb9 0.100',
      '0.2       3fc9 0.200',
      '0.1 + 0.2 3fd3 0.300',
      '0.3       3fd3 0.299',
    ];
    expect(tablaDe(pegadas)?.dobleces).toEqual([10, 15]);
  });

  it('no se dobla dentro de una cabecera de varias palabras, que se quedaría sin su número', () => {
    const lineas = [
      'claves        p   punteros por clave   tope',
      '1000       0.50                 2.04   21.9',
      '1000000    0.50                 2.00   41.9',
      '1000       0.25                 1.37   21.3',
    ];
    // Detrás de «p» y detrás de «clave», no entre «punteros» y «por».
    expect(tablaDe(lineas)?.dobleces).toEqual([14, 34]);
  });

  it('una sola fila más larga no esconde las columnas de las demás', () => {
    const regiones = Array.from({ length: 9 }, (_, i) => `7ffff7c0000${i} r--p 00000000 103:04      libc`);
    const tabla = tablaDe([...regiones, 'ffffffffff600 --xp 00000000 00:00       [vsyscall]']);
    expect(tabla?.dobleces).toEqual([13, 18, 27, 34]);
  });

  it('una línea corta de al lado también cuenta: tiene que seguir alineada', () => {
    const tabla = tablaDe(['   24: iconst      1', '   26: iadd        2', '   29: ireturn']);
    expect(tabla?.huecos[0]).toEqual({ desde: 0, hasta: 3, deja: 0 });
    expect(numeros(tabla?.seJuntan)).toEqual([0, 1, 2]);
  });
});

describe('las piezas de una línea', () => {
  it('un tabulador mide lo que falta para la siguiente parada', () => {
    expect(piezasDe('ab\tc')).toEqual([
      { clase: 'letras', texto: 'ab' },
      { clase: 'blanco', texto: '\t', fijas: 6, sobran: 0 },
      { clase: 'letras', texto: 'c' },
    ]);
    expect(piezasDe('\tc', [], 6)).toEqual([
      { clase: 'blanco', texto: '\t', fijas: 2, sobran: 0 },
      { clase: 'letras', texto: 'c' },
    ]);
    expect(columnaTras('ab\tc')).toBe(9);
  });
});
