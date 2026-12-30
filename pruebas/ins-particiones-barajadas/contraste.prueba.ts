/** Las parejas y los mil clientes, contra lo que imprime `barajar.py`, y lo que dice la solución del ejercicio. */
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import {
  enComun,
  queComparten,
  reparto,
  todasLasParejas,
} from '#dominio/instrumentos/ins-particiones-barajadas/parejas.ts';

const RESULTADOS = readFileSync(
  'ejemplos/resiliencia-entre-servicios/barajar/resultados.json',
  'utf8',
).replaceAll('\\n', '\n');
const CAPITULO = readFileSync('contenido/v7/resiliencia-entre-servicios.mdx', 'utf8');

it('con ocho hay 28 parejas, y se reparten como dice el programa', () => {
  const [, cuantas] = /dos por cliente: (\d+) parejas/u.exec(RESULTADOS) ?? [];
  expect(todasLasParejas(8)).toHaveLength(Number(cuantas));
  const comparten = [...RESULTADOS.matchAll(/^ {2} ?(\d+) comparten (\d)$/gmu)].map(([, parejas]) =>
    Number(parejas),
  );
  expect(queComparten([0, 4], 8, 'barajadas')).toEqual(comparten);
});

it.each([8, 16] as const)('con %i servidores, las dos de cada cliente son las de su resumen', (n) => {
  const nota = (cliente: number, servidor: number): string =>
    createHash('sha256').update(`${cliente}/${servidor}`).digest('hex');
  const dosDe = (cliente: number): readonly number[] =>
    Array.from({ length: n }, (_, servidor) => ({ servidor, suya: nota(cliente, servidor) }))
      .toSorted((uno, otro) => (uno.suya < otro.suya ? -1 : 1))
      .slice(0, 2)
      .map(({ servidor }) => servidor)
      .toSorted((uno, otro) => uno - otro);
  expect(reparto(n, 'barajadas')).toEqual(Array.from({ length: 1000 }, (_, cliente) => dosDe(cliente)));
});

it.each([8, 16] as const)(
  'con %i servidores, a los mil clientes les pasa lo que imprime el programa',
  (n) => {
    const [malo, ...otros] = reparto(n, 'barajadas');
    if (malo === undefined) throw new RangeError('Falta el malo');
    const cuantos = (comunes: number): number =>
      otros.filter((otra) => enComun(malo, otra) === comunes).length;
    const [, ninguno, alguno] = new RegExp(`^ +${n} +2 +(\\d+) +(\\d+)$`, 'mu').exec(RESULTADOS) ?? [];
    expect([cuantos(2), cuantos(1)]).toEqual([Number(ninguno), Number(alguno)]);
  },
);

it('las del ejercicio, con dieciséis', () => {
  expect(CAPITULO).toContain('Hay 16 × 15 / 2 = 120 parejas.');
  expect(CAPITULO).toContain('En uno solo coinciden 28');
  expect(CAPITULO).toContain('Las otras 91 no comparten nada.');
  expect(queComparten([3, 9], 16, 'barajadas')).toEqual([91, 28, 1]);
  expect(queComparten([2, 3], 16, 'fijas')).toEqual([7, 0, 1]);
});
