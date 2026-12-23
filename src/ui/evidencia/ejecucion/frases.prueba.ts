/** Lo que se dice de lo que el depurador no enseña, y de cada casilla que se toca. */
import { describe, expect, it } from 'vitest';
import { bloque, dato, instante, marco } from './_pruebas/fabrica.ts';
import { Historia } from './cambios.ts';
import { contarPaso, dichaEntera, explicarDato } from './contar.ts';

const programa = (...lineas: readonly string[]) => new Map([['p.c', lineas.join('\n')]]);
const entero = (nombre: string, lugar: number, valor: string) =>
  dato(`m/${nombre}`, { nombre, desplazamiento: lugar * 8, valor });

describe('escribir en un bloque que ya está libre', () => {
  const p = dato('m/p', { nombre: 'p', tipo: 'int *', bytes: 8, apuntaA: 'b1', valor: '‹A›' });
  const contar = (linea: string, estado: 'reservado' | 'liberado' = 'liberado') => {
    const quieto = instante({
      pila: [marco('m', 'main', [p, entero('n', 1, '7')])],
      bloques: [
        bloque(
          'b1',
          16,
          estado === 'liberado' ? [] : [dato('b1/0', { nombre: 'bloque 1', valor: '5' })],
          estado,
        ),
      ],
    });
    return contarPaso(new Historia([quieto, { ...quieto }, { ...quieto }], programa(linea)), 0);
  };

  it.each([
    ['p->x = 50;', 'Escribe `50` en el bloque 1, que ya está libre. Ninguna variable cambia.'],
    ['*p = n;', 'Escribe `7` en el bloque 1, que ya está libre. Ninguna variable cambia.'],
    ['p[2] += 1;', 'Escribe en el bloque 1, que ya está libre. Ninguna variable cambia.'],
  ])('`%s` se cuenta', (linea, frase) => {
    expect(contar(linea)).toBe(frase);
  });

  it.each([
    ['con una condición no se sabe si lo hace', 'if (n > 3) p->x = 50;', 'liberado'],
    ['si el bloque sigue vivo, lo que cambia ya lo dice el depurador', '*p = 5;', 'reservado'],
    ['leer de él no es escribir', 'n = 7;', 'liberado'],
  ] as const)('%s', (_, linea, estado) => {
    expect(contar(linea, estado)).toBe('No cambia nada en la memoria. Sigue por la línea 1.');
  });
});

it('lo que se imprime sin salto de línea espera, y se dice qué es', () => {
  const quieto = instante({ pila: [marco('m', 'main', [entero('n', 0, '7')])] });
  const historia = new Historia([quieto, { ...quieto }, { ...quieto }], programa('printf("n vale %d", n);'));
  expect(contarPaso(historia, 0)).toBe('`n vale 7` queda preparado: se verá con el próximo salto de línea.');
  expect(contarPaso(historia, 1)).toBe('`n vale 7` queda preparado: se verá con el próximo salto de línea.');
});

describe('lo que se lee al tocar una casilla', () => {
  const explicar = (tocado: ReturnType<typeof dato>) => {
    const pila = [marco('m', 'main', [tocado])];
    const historia = new Historia(
      [instante({ pila, bloques: [bloque('b1', 16, [], 'liberado')] })],
      new Map(),
    );
    const explicacion = explicarDato(historia, 0, tocado.id);
    return explicacion === null ? null : dichaEntera(explicacion);
  };

  it.each([
    [
      dato('marca', { tipo: 'char', bytes: 1, valor: "97 'a'" }),
      "`marca` vale `'a'`. Es un `char` de 1 byte.",
    ],
    [
      dato('p', { tipo: 'int *', bytes: 8, valor: '‹A›', apuntaA: 'b1' }),
      '`p` apunta al bloque 1, que ya está libre. Es un `int *`.',
    ],
    [
      dato('p', { tipo: 'int *', bytes: 8, valor: '0x0' }),
      '`p` está en nulo: no apunta a nada. Es un `int *`.',
    ],
    [
      dato('fin', { tipo: 'int *', bytes: 8, valor: '‹B›' }),
      '`fin` guarda la dirección B, que aquí no es de nadie. Es un `int *`.',
    ],
    [dato('n', { estado: 'sin-inicializar' }), '`n` todavía no tiene valor. Es un `int` de 4 bytes.'],
  ])('%#', (tocado, dicho) => {
    expect(explicar(tocado)).toBe(dicho);
  });
});
