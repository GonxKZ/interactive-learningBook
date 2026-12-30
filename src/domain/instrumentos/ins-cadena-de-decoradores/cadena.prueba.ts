import { readFileSync } from 'node:fs';
import { fc, test } from '@fast-check/vitest';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { iniciar, reducir, siguiente } from './cadena.ts';
import type { Estado } from './cadena.ts';
import { CAPAS, deLaClave, deshacer, INSTRUCCIONES, SIN_CAPAS, vaPorParejas } from './capas.ts';
import type { Clase } from './capas.ts';

const guardado = z.object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) });
const { pasos } = guardado.parse(
  JSON.parse(readFileSync('ejemplos/patrones-clasicos-de-estructura/capas/resultados.json', 'utf8')),
);
const impreso = (id: string): string => pasos.find((paso) => paso.id === id)?.salida ?? '';

function hastaElFinal(clases: readonly Clase[], datos: readonly number[], bloque: number): Estado {
  let estado = iniciar({ clases, datos, bloque });
  for (let accion = siguiente(estado); accion !== null; accion = siguiente(estado))
    estado = reducir(estado, accion).estado;
  return estado;
}
/** Una fila del mapa: casi todo hierba. */
const FILA = [0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 2, 2, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0, 0];

describe('las cuentas del capítulo', () => {
  it('las instrucciones de cada capa son lo que crece la fila de las virtuales', () => {
    const [, fila = ''] = /^virtual +(.*)$/m.exec(impreso('instrucciones')) ?? [];
    const medidas = fila
      .trim()
      .split(/ +/)
      .map((numero) => Number(numero.replace(',', '.')));
    const hasta = (cuantas: number): number =>
      (['clave', 'suma', 'cuenta'] as const)
        .slice(0, cuantas)
        .reduce((suma, clase) => suma + (INSTRUCCIONES[clase] ?? 0), SIN_CAPAS);
    expect([1, 2, 3].map(hasta)).toEqual(medidas);
  });

  it('comprimir después de cifrar no encuentra nada que se repita', () => {
    const bien = hastaElFinal(['comprime', 'cifra'], FILA, 4).disco;
    const mal = hastaElFinal(['cifra', 'comprime'], FILA, 4).disco;
    expect(bien).toHaveLength(10);
    expect(mal.length).toBeGreaterThanOrEqual(FILA.length);
  });
});

it('de uno en uno se llama a cada objeto una vez por byte, y por bloques una vez por bloque', () => {
  const datos = FILA.slice(0, 8);
  expect(hastaElFinal(['clave', 'suma', 'cuenta'], datos, 1).llamadas).toBe(8 * 4);
  expect(hastaElFinal(['clave', 'suma', 'cuenta'], datos, 8).llamadas).toBe(4);
  expect(hastaElFinal(['clave', 'suma', 'cuenta'], datos, 1).capas).toEqual(
    hastaElFinal(['clave', 'suma', 'cuenta'], datos, 8).capas,
  );
});

it('la suma es la de `ConSuma`, con la vuelta de un `uint32_t`', () => {
  const { capas } = hastaElFinal(['suma'], [255, 254, 253, 252, 251, 250, 249], 1);
  let suma = 0n;
  for (const byte of [255n, 254n, 253n, 252n, 251n, 250n, 249n]) suma = (suma * 31n + byte) % 4_294_967_296n;
  expect(capas[0]?.lleva).toBe(Number(suma));
});

test.prop([
  fc.uniqueArray(fc.constantFrom(...CAPAS), { maxLength: 4 }),
  fc.array(fc.nat({ max: 255 }), { maxLength: 40 }),
  fc.integer({ min: 1, max: 12 }),
])('en cualquier orden, quitando las capas al revés vuelve lo que había', (clases, datos, bloque) => {
  const { disco, enCamino } = hastaElFinal(clases, datos, bloque);
  expect(enCamino).toEqual([]);
  expect(deshacer(clases, disco)).toEqual(datos);
});

describe('lo que suelta la que comprime va de dos en dos', () => {
  const VAN: readonly (readonly [readonly Clase[], boolean])[] = [
    [['comprime'], true],
    [['cifra', 'comprime'], true],
    [['comprime', 'suma', 'cuenta'], true],
    [['comprime', 'cifra'], false],
    [['comprime', 'clave', 'cuenta'], false],
    [['cuenta'], false],
    [[], false],
  ];
  it.each(VAN)('%j', (clases, van) => {
    expect(vaPorParejas(clases)).toBe(van);
  });

  test.prop([
    fc.uniqueArray(fc.constantFrom(...CAPAS), { maxLength: 4 }).filter(vaPorParejas),
    fc.array(fc.nat({ max: 3 }), { maxLength: 40 }),
    fc.integer({ min: 1, max: 12 }),
  ])('y los que dicen cuántos suman los que había', (clases, datos, bloque) => {
    const { disco } = hastaElFinal(clases, datos, bloque);
    const cuantos = disco.filter((_, i) => i % 2 === 0);
    expect(cuantos.reduce((suma, uno) => suma + uno, 0)).toBe(datos.length);
  });
});

test.prop([fc.nat({ max: 200 })])('la clave da siempre el mismo byte', (lugar) => {
  expect(deLaClave(lugar)).toBe(deLaClave(lugar));
  expect(deLaClave(lugar)).toBeGreaterThanOrEqual(0);
  expect(deLaClave(lugar)).toBeLessThan(256);
});
