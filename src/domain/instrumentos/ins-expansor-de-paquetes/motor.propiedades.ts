import { fc, test } from '@fast-check/vitest';
import { expect } from 'vitest';
import { probarAccionesDelLector } from '#aplicacion/laboratorio/_pruebas/arnes.ts';
import { analizar } from './analizar.ts';
import { escribir, OPERADORES } from './arbol.ts';
import type { Accion } from './estado.ts';
import { mesaDelExpansor } from './instrumento.ts';

probarAccionesDelLector(mesaDelExpansor, fc.constant<Accion>({ tipo: 'repartir' }));

const operador = fc.constantFrom(...OPERADORES);
/** Expresiones con el paquete, hechas de trozos que se entienden. */
const patron = fc.letrec<{ readonly uno: string }>((atar) => ({
  uno: fc.oneof(
    { maxDepth: 3 },
    fc.constant('n'),
    fc.tuple(atar('uno'), operador).map(([uno, signo]) => `${uno} ${signo} x`),
    atar('uno').map((uno) => `g(${uno}, 2)`),
    atar('uno').map((uno) => `(${uno})`),
  ),
})).uno;

test.prop([patron])('lo que se lee se vuelve a escribir igual', (suyo) => {
  for (const texto of [`f(${suyo}...)`, `f((... + (${suyo})), 1)`, `(g(${suyo}) * ... * 7)`]) {
    const leido = analizar(texto);
    expect('arbol' in leido ? escribir(leido.arbol) : leido.error).toBe(texto);
  }
});

test.prop([fc.string({ maxLength: 30 })])('cualquier cosa se lee o se dice qué le pasa', (texto) => {
  const leido = analizar(texto);
  expect('arbol' in leido || leido.error.length > 0).toBe(true);
});
