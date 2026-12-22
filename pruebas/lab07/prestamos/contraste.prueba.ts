/**
 * El motor contra `rustc`, con los programas de `casos.ts` y `generar.ts` y lo que `contrastar.ts` guardó en
 * `realidad.json`. Así se comprueba en cualquier máquina, aunque no tenga Rust.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { CASOS } from './casos.ts';
import { segunElMotor } from './resumen.ts';
import type { Familia } from './resumen.ts';

const dichos = z.array(z.string());
const realidad = z
  .object({ version: z.string(), casos: dichos, sueltos: dichos, cuidadosos: dichos, firmas: dichos })
  .parse(JSON.parse(readFileSync(new URL('realidad.json', import.meta.url), 'utf8')));

/** La prueba de mutación repite esto por cada cambio que hace en el motor. Con una muestra le basta. */
const CADA = process.env['STRYKER_MUTATOR_WORKER'] === undefined ? 1 : 15;
const LOTE = 250;
const lotesDe = (familia: Familia): readonly number[] =>
  Array.from({ length: Math.ceil(realidad[familia].length / LOTE) }, (_, lote) => lote * LOTE);

/**
 * Los que no salen iguales. En todos, el mismo préstamo dura demasiado por más de un motivo: se devuelve en varios
 * sitios (124 y 1281), se guarda en dos (1219) o se guarda y además se devuelve (2720). `rustc` señala uno solo, el que
 * le queda a menos pasos en su código intermedio, que tiene temporales que la mesa no imita. En 1281 le empatan tres y
 * se queda con el primero. Se ha mirado en el grafo que escribe con `-Zdump-mir=nll`.
 */
const DIFERENTES: Readonly<Partial<Record<Familia, readonly number[]>>> = {
  sueltos: [124, 1219, 1281, 2720],
  cuidadosos: [124],
};

/** Los programas de un lote en los que el motor y `rustc` no dicen lo mismo, sin contar los que ya se sabe. */
const distintos = (familia: Familia, desde: number): readonly unknown[] =>
  realidad[familia].slice(desde, desde + LOTE).flatMap((rustc, lugar) => {
    const numero = desde + lugar;
    if (numero % CADA !== 0) return [];
    const motor = segunElMotor(familia, numero);
    return (motor === rustc) === (DIFERENTES[familia]?.includes(numero) === true)
      ? [{ numero, motor, rustc }]
      : [];
  });

describe('el motor y rustc', () => {
  it('hay programas de sobra, muchos compilan y salen todos los errores que la mesa conoce', () => {
    const { version, casos, sueltos, cuidadosos, firmas } = realidad;
    expect(version).toContain('1.98');
    expect(casos).toHaveLength(CASOS.length);
    expect([sueltos, cuidadosos, firmas].map(({ length }) => length)).toEqual([3000, 3000, 1500]);
    expect(cuidadosos.filter((dicho) => dicho === '').length).toBeGreaterThan(1000);
    // Una clase de error que no sale en ningún programa es una clase que no se ha comprobado.
    const salen = new Set([...casos, ...sueltos, ...cuidadosos, ...firmas].join(' ').match(/E\d{4}/gu));
    expect([...salen].sort()).toEqual([
      'E0106',
      'E0261',
      'E0381',
      'E0382',
      'E0384',
      'E0499',
      'E0502',
      'E0503',
      'E0505',
      'E0506',
      'E0507',
      'E0515',
      'E0521',
      'E0594',
      'E0596',
      'E0597',
      'E0621',
      'E0716',
    ]);
  });

  it.each(CASOS.map((codigo, numero) => ({ numero, codigo })))(
    'caso $numero: dicen lo mismo de $codigo',
    ({ numero }) => {
      expect(segunElMotor('casos', numero)).toBe(realidad.casos[numero]);
    },
  );

  it.each(
    (['sueltos', 'cuidadosos', 'firmas'] as const).flatMap((familia) =>
      lotesDe(familia).map((desde) => ({ familia, desde })),
    ),
  )(
    'programas $familia, desde el $desde',
    ({ familia, desde }) => {
      expect(distintos(familia, desde)).toEqual([]);
    },
    120_000,
  );
});
