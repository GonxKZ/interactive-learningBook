import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { enteroLeido, numeroEscrito } from './numeros.ts';

const milesimas = fc.integer({ min: -2_000_000_000, max: 2_000_000_000 }).map((entero) => entero / 1000);

describe('un número escrito', () => {
  test.prop([milesimas])('se puede volver a leer y da el mismo', (numero) => {
    const leido = numeroEscrito(numero).replaceAll('\u202F', '').replace(',', '.').replace('−', '-');
    expect(Number(leido)).toBe(numero === 0 ? 0 : numero);
  });

  test.prop([fc.bigInt()])('va junto hasta cuatro cifras y de tres en tres desde cinco', (numero) => {
    const cifras = String(numero < 0n ? -numero : numero).length;
    const escrito = numeroEscrito(numero);
    expect(escrito).toMatch(cifras < 5 ? /^−?\d{1,4}$/u : /^−?\d{1,3}(?:\u202F\d{3})+$/u);
    expect(escrito.startsWith('−')).toBe(numero < 0n);
  });

  test.prop([fc.bigInt()])('un entero se vuelve a leer con todas sus cifras', (numero) => {
    expect(enteroLeido(numeroEscrito(numero))).toBe(numero);
  });
});
