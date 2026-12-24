import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { mesaDelPuntoFijo } from './instrumento.ts';
import { motor } from './motor.ts';
import type { Operacion } from './motor.ts';

probarAccionesDelLector(
  mesaDelPuntoFijo,
  fc.oneof(
    { weight: 4, arbitrary: fc.constant({ tipo: 'sigue' as const }) },
    {
      weight: 1,
      arbitrary: fc.record({
        tipo: fc.constant('suma-un-paso' as const),
        cual: fc.constantFrom('a' as const, 'b' as const),
      }),
    },
  ),
);

/** Un número que cae justo en un paso, escrito como fracción para no perder nada. */
const guardados = fc.integer({ min: -(2 ** 31), max: 2 ** 31 - 1 });
const escrito = (guardado: number): string => `${guardado}/65536`;

function resultadoDe(operacion: Operacion, a: number, b: number) {
  let estado = motor.iniciar({ operacion, a: escrito(a), b: escrito(b), ancho: 64 });
  for (let i = 0; i < 3; i++) estado = motor.reducir(estado, { tipo: 'sigue' }).estado;
  return estado;
}

test.prop([guardados, guardados])('la suma es la de dos `int32_t`', (a, b) => {
  expect(resultadoDe('suma', a, b).resultado).toBe((a + b) | 0);
});

test.prop([guardados, guardados])('el producto es `(int32_t)(((int64_t)a * b) >> 16)`', (a, b) => {
  expect(resultadoDe('producto', a, b).resultado).toBe(
    Number(BigInt.asIntN(32, (BigInt(a) * BigInt(b)) >> 16n)),
  );
});

test.prop([guardados, guardados])('la división es `(int32_t)((int64_t)a * 65536 / b)`', (a, b) => {
  const { resultado, muerto } = resultadoDe('division', a, b);
  expect(muerto).toBe(b === 0);
  if (b !== 0) expect(resultado).toBe(Number(BigInt.asIntN(32, (BigInt(a) * 65_536n) / BigInt(b))));
});
