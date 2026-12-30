/**
 * El motor contra `rustc`, con los programas de `casos.ts` y `generar.ts` y lo que `contrastar.ts` guardó en
 * `realidad.json`. Así se comprueba en cualquier máquina, aunque no tenga Rust.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { comprobarPrograma } from '#dominio/laboratorios/lab07/prestamos/rust.ts';
import { CASOS, NEGADOS } from './casos.ts';
import { segunElMotor } from './resumen.ts';
import type { Familia } from './resumen.ts';

const dichos = z.array(z.string());
const realidad = z
  .object({
    version: z.string(),
    casos: dichos,
    sueltos: dichos,
    cuidadosos: dichos,
    firmas: dichos,
    anidados: dichos,
    caminos: dichos,
    negados: dichos,
    casosConPolonius: dichos,
    caminosConPolonius: dichos,
  })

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
 *
 * El 1034 de los anidados es de otra clase: a una estructura le faltan dos trozos, cada uno por una rama de un
 * `if !(… && …)`. Al usarla entera `rustc` se fija en uno y la mesa en el otro, y por eso la mesa cuenta un error más.
 */
const DIFERENTES: Readonly<Partial<Record<Familia, readonly number[]>>> = {
  sueltos: [124, 1219, 1281, 2720],
  cuidadosos: [124],
  anidados: [1034],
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
    const { version, casos, sueltos, cuidadosos, firmas, anidados, caminos } = realidad;

    expect(version).toContain('1.98');
    expect(casos).toHaveLength(CASOS.length);
    expect([sueltos, cuidadosos, firmas, anidados, caminos].map(({ length }) => length)).toEqual([
      3000, 3000, 1500, 2000, 1000,
    ]);

    expect(cuidadosos.filter((dicho) => dicho === '').length).toBeGreaterThan(1000);
    // Una clase de error que no sale en ningún programa es una clase que no se ha comprobado.
    const salen = new Set(
      [...casos, ...sueltos, ...cuidadosos, ...firmas, ...anidados].join(' ').match(/E\d{4}/gu),
    );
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

  it('de lo que la mesa dice que tampoco compila, `rustc` no compila nada', () => {
    expect(realidad.negados).toHaveLength(NEGADOS.length);
    expect(realidad.negados.filter((dicho) => dicho === '')).toEqual([]);
    for (const codigo of NEGADOS) expect(comprobarPrograma(codigo)).toMatchObject({ noCompila: true });
  });

  it.each(
    (['sueltos', 'cuidadosos', 'firmas', 'anidados', 'caminos'] as const).flatMap((familia) =>
      lotesDe(familia).map((desde) => ({ familia, desde })),
    ),
  )(
    'programas $familia, desde el $desde',
    ({ familia, desde }) => {
      expect(distintos(familia, desde)).toEqual([]);
    },
    120_000,
  );

  /**
   * En el 767 y en el 898 a una referencia se le asigna lo que salió de ella: `s = r;` y después `r = s;`. Al asignar `r`
   * lo que estaba prestado ya es otra cosa, y el motor da aquel préstamo por acabado. `rustc` lo sigue contando y se
   * queja al leer `r`.
   */
  const CON_POLONIUS_DIFERENTES: readonly number[] = [767, 898];

  it('siguiendo los caminos acepta lo mismo que `rustc` con Polonius', () => {
    const { casosConPolonius, caminosConPolonius, caminos } = realidad;
    const seAparta = (familia: Familia, dice: readonly string[]): readonly number[] =>
      dice.flatMap((rustc, numero) =>
        numero % CADA === 0 && segunElMotor(familia, numero, 'polonius') !== rustc ? [numero] : [],
      );
    expect(seAparta('casos', casosConPolonius)).toEqual([]);
    expect(seAparta('caminos', caminosConPolonius)).toEqual(
      CON_POLONIUS_DIFERENTES.filter((numero) => numero % CADA === 0),
    );

    // Si las dos cuentas dijeran siempre lo mismo, con esto no se habría comprobado nada.
    const cambian = caminos.filter((conLaDeSiempre, numero) => conLaDeSiempre !== caminosConPolonius[numero]);
    expect(cambian.length).toBeGreaterThan(100);
  });
});
