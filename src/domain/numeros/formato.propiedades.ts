/**
 * El formato a medida contra la máquina de verdad: con los tamaños de binary16, binary32 y binary64 tiene
 * que redondear cualquier número igual que lo hace el motor de JavaScript.
 */
import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { casos } from '#dominio/compartido/_pruebas/casos.ts';
import { binary16, binary32, binary64, redondear, valorDeOrden, vecinosDe } from './formato.ts';
import type { Formato } from './formato.ts';
import { absoluto, comparar, deTexto, racional, restar } from './racional.ts';
import type { Racional } from './racional.ts';

const vista = new DataView(new ArrayBuffer(8));

function deDouble(numero: number): Racional {
  const propia = new DataView(new ArrayBuffer(8));
  propia.setFloat64(0, numero);
  const orden = propia.getBigUint64(0) & ((1n << 63n) - 1n);
  const valor = valorDeOrden(binary64, orden) ?? racional(0n);
  return numero < 0 ? { n: -valor.n, d: valor.d } : valor;
}

const finitos = fc.double({ noNaN: true, noDefaultInfinity: true });
const formatos = fc.record<Formato>({
  exponente: fc.integer({ min: 2, max: 8 }),
  fraccion: fc.integer({ min: 1, max: 23 }),
  subnormales: fc.boolean(),
});
const razonables = fc
  .tuple(fc.bigInt({ min: 1n, max: 10n ** 9n }), fc.bigInt({ min: 1n, max: 10n ** 9n }))
  .map(([n, d]) => racional(n, d));

describe('contra JavaScript', () => {
  test.prop([finitos], { numRuns: casos(2000) })('de double a float redondea como Math.fround', (numero) => {
    vista.setFloat32(0, numero);
    expect(redondear(binary32, deDouble(numero), 'al-par').orden).toBe(
      BigInt(vista.getUint32(0) & 0x7fffffff),
    );
  });

  test.prop([fc.float({ noNaN: true, noDefaultInfinity: true, min: -70000, max: 70000 })], {
    numRuns: casos(2000),
  })('y a media precisión, como setFloat16', (numero) => {
    vista.setFloat16(0, numero);
    expect(redondear(binary16, deDouble(numero), 'al-par').orden).toBe(BigInt(vista.getUint16(0) & 0x7fff));
  });

  test.prop([fc.integer({ min: 0, max: 10 ** 9 }), fc.integer({ min: -340, max: 320 })], {
    numRuns: casos(1000),
  })('un decimal escrito se lee igual que lo lee Number', (cifras, exponente) => {
    const texto = `${String(cifras)}e${String(exponente)}`;
    vista.setFloat64(0, Number(texto));
    const valor = deTexto(texto);
    expect(valor).not.toBeNull();
    if (valor !== null) expect(redondear(binary64, valor, 'al-par').orden).toBe(vista.getBigUint64(0));
  });
});

describe('leyes del redondeo', () => {
  test.prop([formatos, razonables])(
    'los vecinos encierran al número y no hay otro en medio',
    (formato, valor) => {
      const { abajo, arriba } = vecinosDe(formato, valor);
      const menor = valorDeOrden(formato, abajo);
      const mayor = valorDeOrden(formato, arriba);
      expect(menor).not.toBeNull();
      if (menor !== null) expect(comparar(menor, valor)).not.toBe(1);
      if (mayor !== null) expect(comparar(valor, mayor)).not.toBe(1);
      const salto = formato.subnormales || abajo > 0n ? 1n : 1n << BigInt(formato.fraccion);
      if (abajo !== arriba) expect(arriba - abajo).toBe(salto);
    },
  );

  test.prop([formatos, razonables])('ningún otro vecino queda más cerca que el elegido', (formato, valor) => {
    const { abajo, arriba } = vecinosDe(formato, valor);
    const elegido = valorDeOrden(formato, redondear(formato, valor, 'al-par').orden);
    if (elegido === null) return;
    const distancia = absoluto(restar(elegido, valor));
    for (const orden of [abajo, arriba]) {
      const otro = valorDeOrden(formato, orden);
      if (otro !== null) expect(comparar(distancia, absoluto(restar(otro, valor)))).not.toBe(1);
    }
  });

  test.prop([formatos, razonables])('redondear lo redondeado no cambia nada', (formato, valor) => {
    for (const modo of ['al-par', 'hacia-cero', 'hacia-arriba', 'hacia-abajo'] as const) {
      const { orden } = redondear(formato, valor, modo);
      const otra = valorDeOrden(formato, orden);
      if (otra !== null) expect(redondear(formato, otra, modo).orden).toBe(orden);
    }
  });
});
