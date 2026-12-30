import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDeLaTuberia } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Estado } from './motor.ts';

probarAccionesDelLector(mesaDeLaTuberia, fc.constant({ tipo: 'seguir' as const }));

/** Una operación, con lo que haría sobre una lista entera. */
interface Una {
  readonly texto: string;
  readonly deGolpe: (lista: readonly number[]) => readonly number[];
}
const hasta = (maximo: number): fc.Arbitrary<number> => fc.integer({ min: 0, max: maximo });
const operacion: fc.Arbitrary<Una> = fc.oneof(
  hasta(9).map((k): Una => ({ texto: `.filter(n -> n > ${k})`, deGolpe: (l) => l.filter((n) => n > k) })),
  hasta(4).map((k): Una => ({ texto: `.map(n -> n * ${k} - 1)`, deGolpe: (l) => l.map((n) => n * k - 1) })),
  hasta(5).map((k): Una => ({ texto: `.limit(${k})`, deGolpe: (l) => l.slice(0, k) })),
  hasta(3).map((k): Una => ({ texto: `.skip(${k})`, deGolpe: (l) => l.slice(k) })),
  hasta(9).map((k): Una => ({
    texto: `.takeWhile(n -> n < ${k})`,
    deGolpe: (l) => {
      const corta = l.findIndex((n) => n >= k);
      return corta === -1 ? l : l.slice(0, corta);
    },
  })),
  fc.constant<Una>({ texto: '.sorted()', deGolpe: (l) => l.toSorted((a, b) => a - b) }),
  fc.constant<Una>({ texto: '.distinct()', deGolpe: (l) => [...new Set(l)] }),
);
const lista = fc.array(hasta(9), { minLength: 1, maxLength: 8 });
const operaciones = fc.array(operacion, { maxLength: 5 });

function acabar(programa: string): Estado {
  let estado = motor.iniciar({ programa });
  for (let toca = motor.siguiente(estado); toca !== null; toca = motor.siguiente(estado))
    estado = motor.reducir(estado, toca).estado;
  return estado;
}
const montar = (numeros: readonly number[], unas: readonly Una[], final: string): string =>
  `Stream.of(${numeros.join(', ')})${unas.map(({ texto }) => texto).join('')}${final}`;
const deGolpe = (numeros: readonly number[], unas: readonly Una[]): readonly number[] =>
  unas.reduce<readonly number[]>((van, una) => una.deGolpe(van), numeros);

test.prop([lista, operaciones])(
  'de uno en uno sale lo mismo que haciendo cada operación con la lista entera',
  (numeros, unas) => {
    const { resultado } = acabar(montar(numeros, unas, '.toList()'));
    expect(resultado).toBe(`[${deGolpe(numeros, unas).join(', ')}]`);
  },
);

test.prop([lista, operaciones])('`count` da los que hay, los mire o no', (numeros, unas) => {
  expect(acabar(montar(numeros, unas, '.count()')).resultado).toBe(String(deGolpe(numeros, unas).length));
});

test.prop([lista, operaciones])('`findFirst` nunca pide más que `toList`', (numeros, unas) => {
  const pedidos = (final: string): number =>
    acabar(montar(numeros, unas, final)).elementos.filter(({ como }) => como !== 'espera').length;
  expect(pedidos('.findFirst()')).toBeLessThanOrEqual(pedidos('.toList()'));
});
