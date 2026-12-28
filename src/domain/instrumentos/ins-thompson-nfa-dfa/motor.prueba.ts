import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { thompson } from './automata.ts';
import { leerExpresion } from './expresion.ts';
import { filasDe, motor, nombreDeFila, valeLaFila } from './motor.ts';
import type { Accion, Estado } from './motor.ts';

const con = (escrita: string, texto = ''): Estado => {
  const leida = leerExpresion(escrita);
  if ('error' in leida) throw new Error(leida.error);
  return motor.iniciar({ expresion: leida.expresion, texto });
};
/** Todo lo que se cuenta hasta que no queda nada por hacer, y cómo acaba. */
function entera(principio: Estado): { readonly cuenta: readonly string[]; readonly final: Estado } {
  const cuenta: string[] = [];
  let estado = principio;
  for (let paso = 0; paso < 300; paso += 1) {
    const accion = motor.siguiente(estado);
    if (accion === null) return { cuenta, final: estado };
    const { estado: despues, sucesos } = motor.reducir(estado, accion);
    cuenta.push(...sucesos.map((suceso) => motor.narrar(suceso).texto));
    estado = despues;
  }
  throw new Error('no acaba');
}
const tras = (estado: Estado, ...acciones: readonly Accion[]): Estado =>
  acciones.reduce((va, accion) => motor.reducir(va, accion).estado, estado);
const montado = (estado: Estado): Estado => {
  let va = estado;
  while (va.filas.length === 0) va = motor.reducir(va, { tipo: 'sigue' }).estado;
  return va;
};

describe('los enteros de L', () => {
  const { cuenta, final } = entera(con('0|[1-9](_?[0-9])*', '12_3'));

  it('leyendo se pasa por las filas A, C, D, E y D', () => {
    const leidas = cuenta.filter((una) => una.startsWith('Lee')).map((una) => /fila (.)\.$/u.exec(una)?.[1]);
    // En el paseo se van poniendo nombres según salen: B es la primera que sale.
    expect(leidas).toEqual(['B', 'C', 'D', 'C']);
    expect(cuenta).toContain('Se ha acabado `12_3`, y vale.');
  });

  it('la tabla que queda dice lo mismo que la del capítulo, que tiene un estado menos', () => {
    const { pasos } = z
      .object({ pasos: z.array(z.object({ id: z.string(), salida: z.string() })) })
      .parse(JSON.parse(readFileSync('ejemplos/gramaticas/de-l/resultados.json', 'utf8')));
    const [, ...renglones] = (pasos.find(({ id }) => id === 'tabla-entero')?.salida ?? '')
      .trimEnd()
      .split('\n');
    const minima = renglones.map((renglon) => {
      const [, ...va] = renglon.trim().split(/\s+/u);
      return { va: va.slice(0, 3), vale: va.at(-1) === 'sí' };
    });
    expect(final.filas).toHaveLength(5);
    // Cada fila hace lo que una del capítulo. Dos hacen lo que la misma.
    const deCual = [0, 2, 2, 3, 1];
    final.filas.forEach(({ va }, fila) => {
      const suya = minima[deCual[fila] ?? -1];
      expect(valeLaFila(final, fila), nombreDeFila(fila)).toBe(suya?.vale);
      expect(va.map((a) => (typeof a === 'number' ? String(deCual[a]) : '-'))).toEqual(suya?.va);
    });
  });
});

it('lo que ya está en la tabla se lee sin mirar los estados', () => {
  const { final } = entera(con('(a|b)*a(a|b)', 'ab'));
  const otra = tras(final, { tipo: 'otra-vez' });
  const { estado, sucesos } = motor.reducir(otra, { tipo: 'letra', letra: 'a' });
  expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
    'Lee `a`. La tabla ya sabe que de A se va a B.',
  ]);
  expect(estado.filas).toBe(otra.filas);
});

it('una letra que no lleva a ningún sitio acaba con el texto, y se puede empezar otro', () => {
  const uno = montado(con('ab', 'x'));
  const { estado, sucesos } = motor.reducir(uno, { tipo: 'letra', letra: 'x' });
  expect(sucesos.map((suceso) => motor.narrar(suceso).texto)).toEqual([
    'Con `x` no se puede seguir desde A. El texto no vale.',
  ]);
  expect(estado.en).toBeNull();
  expect(motor.reducir(estado, { tipo: 'letra', letra: 'a' }).estado).toBe(estado);
  expect(tras(estado, { tipo: 'otra-vez' }, { tipo: 'letra', letra: 'a' }).en).toBe(1);
});

it('antes de montarlo no se lee nada', () => {
  const uno = con('ab');
  for (const accion of [{ tipo: 'letra', letra: 'a' }, { tipo: 'otra-vez' }] as const)
    expect(motor.reducir(uno, accion).estado).toBe(uno);
});

it.each([
  ['(a|b)*a', 3],
  ['(a|b)*a(a|b)', 5],
  ['(a|b)*a(a|b)(a|b)', 9],
])('`%s` da %i filas', (escrita, filas) => {
  const leida = leerExpresion(escrita);
  if ('error' in leida) throw new Error(leida.error);
  const automata = thompson(leida.expresion);
  expect(filasDe(automata, 20)).toBe(filas);
  expect(filasDe(automata, filas - 1)).toBeNull();
  expect(entera(con(escrita)).final.filas).toHaveLength(filas);
});
