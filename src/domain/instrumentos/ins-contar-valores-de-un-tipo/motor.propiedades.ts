import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import type { Accion } from './estado.ts';
import { figuraDe } from './figura.ts';
import { mesaDeContar } from './instrumento.ts';
import { leer } from './leer.ts';
import { cuantos, escribir, valores } from './tipos.ts';
import type { Tipo } from './tipos.ts';

probarAccionesDelLector(mesaDeContar, fc.constant<Accion>({ tipo: 'contar' }));

const tipos: fc.Arbitrary<Tipo> = fc.letrec<{ readonly uno: Tipo }>((atar) => ({
  uno: fc.oneof(
    { maxDepth: 2 },
    fc
      .constantFrom('bool', 'Palo', 'Fallo', 'monostate')
      .map((nombre): Tipo => ({ clase: 'suelto', nombre })),
    atar('uno').map((de): Tipo => ({ clase: 'opcional', de })),
    fc.tuple(atar('uno'), atar('uno')).map((partes): Tipo => ({ clase: 'producto', nombre: 'pair', partes })),
    fc.array(atar('uno'), { minLength: 1, maxLength: 3 }).map((partes): Tipo => ({ clase: 'suma', partes })),
    fc.tuple(atar('uno'), atar('uno')).map(([de, a]): Tipo => ({ clase: 'funcion', de, a })),
  ),
})).uno;

test.prop([tipos])('se enseñan tantos valores como dice la cuenta, y todos distintos', (tipo) => {
  fc.pre(cuantos(tipo) <= 256n);
  const todos = valores(tipo);
  expect(BigInt(todos.length)).toBe(cuantos(tipo));
  expect(new Set(todos).size).toBe(todos.length);
  const enLaFigura = figuraDe(tipo)?.filas.flatMap((fila) => fila.valores) ?? [];
  expect(enLaFigura.toSorted()).toEqual(todos.toSorted());
});

test.prop([tipos])('lo que se escribe se vuelve a leer igual', (tipo) => {
  fc.pre(!('error' in leer(escribir(tipo))));
  expect(leer(escribir(tipo))).toEqual({ tipo });
});
