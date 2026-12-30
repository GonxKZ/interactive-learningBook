import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { alrededorDeLosNumeros, enteroLeido, numeroEscrito } from './numeros.ts';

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

  const palabras = fc.stringMatching(/^[a-zñ, ]{0,8}[a-zñ ]$/u);
  test.prop([fc.array(fc.tuple(palabras, milesimas), { maxLength: 5 }), palabras, fc.nat({ max: 5 })])(
    'se encuentra en una frase, y con lo que tiene alrededor se vuelve a escribir la misma',
    (trozos, final, pedidos) => {
      const escritos = trozos.map(([, numero]) => numeroEscrito(numero));
      const frase = trozos.map(([palabra], i) => `${palabra}${escritos[i] ?? ''}`).join('') + final;
      const cuantos = Math.min(pedidos, trozos.length);
      const alrededor = alrededorDeLosNumeros(frase, cuantos);
      expect(alrededor).toHaveLength(cuantos + 1);
      expect(alrededor.map((uno, i) => uno + (i < cuantos ? (escritos[i] ?? '') : '')).join('')).toBe(frase);
    },
  );
});
