import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { sumarUno } from './catalogo.ts';
import type { Ejecucion, Maquina, Orden } from './maquina.ts';
import { darPaso, ejecutar, empezar, escribirCinta } from './maquina.ts';

const simbolos = fc.constantFrom(' ', '0', '1');
const estados = fc.constantFrom('a', 'b', 'c');
const maquinas: fc.Arbitrary<Maquina> = fc.record({
  inicio: fc.constant('a'),
  entrada: fc.string({ unit: fc.constantFrom('0', '1'), maxLength: 5 }),
  tabla: fc.uniqueArray(
    fc.record<Orden>({
      estado: estados,
      lee: simbolos,
      escribe: simbolos,
      mueve: fc.constantFrom<1 | -1>(1, -1),
      sigue: fc.constantFrom('a', 'b', 'c', '.'),
    }),
    { selector: ({ estado, lee }) => estado + lee, minLength: 1, maxLength: 9 },
  ),
});
/**
 * Tablas completas de dos estados que casi nunca cambian lo que leen y no se paran. Una de cada pocas
 * acaba yendo y viniendo, que es lo que hace falta para probar las repeticiones.
 */
const casillas = ['a', 'b'].flatMap((estado) => [' ', '0', '1'].map((lee) => ({ estado, lee })));
const maquinasQueVuelven: fc.Arbitrary<Maquina> = fc
  .tuple(
    fc.string({ unit: fc.constantFrom('0', '1'), maxLength: 4 }),
    fc.array(
      fc.record({
        cambia: fc.boolean(),
        mueve: fc.constantFrom<1 | -1>(1, -1),
        sigue: fc.constantFrom('a', 'b'),
      }),
      { minLength: casillas.length, maxLength: casillas.length },
    ),
  )
  .map(([entrada, decisiones]) => ({
    inicio: 'a',
    entrada,
    tabla: casillas.flatMap(({ estado, lee }, i): readonly Orden[] => {
      const decision = decisiones[i];
      if (decision === undefined) return [];
      const { cambia, mueve, sigue } = decision;
      return [{ estado, lee, escribe: cambia && lee === '0' ? '1' : lee, mueve, sigue }];
    }),
  }));
/** Todo lo que hace falta para seguir: el estado, la cabeza y lo escrito, sin los blancos de los lados. */
const nota = ({ estado, cabeza, cinta }: Ejecucion): string =>
  `${estado}|${cabeza}|${escribirCinta(cinta, -60, 60)}`;

describe('leyes de la máquina', () => {
  test.prop([fc.nat(999_999)])('sumar uno suma uno', (numero) => {
    const { cinta, fin } = ejecutar(sumarUno(String(numero)), 100);
    expect(escribirCinta(cinta).trim()).toBe(String(numero + 1));
    expect(fin?.tipo).toBe('se-para');
  });

  test.prop([maquinas, fc.nat(40)])(
    'cada paso cambia una casilla como mucho y mueve la cabeza una',
    (maquina, n) => {
      const antes = ejecutar(maquina, n);
      const despues = darPaso(antes);
      if (despues.paso === antes.paso) return;
      const [uno, otro] = [escribirCinta(antes.cinta, -60, 60), escribirCinta(despues.cinta, -60, 60)];
      const cambiadas = Array.from(uno, (_, i) => i).filter((i) => uno.charAt(i) !== otro.charAt(i));
      expect(cambiadas.every((i) => i - 60 === antes.cabeza)).toBe(true);
      expect(Math.abs(despues.cabeza - antes.cabeza)).toBe(1);
    },
  );

  test.prop([maquinasQueVuelven])('si dice que se repite, los dos instantes son iguales', (maquina) => {
    const { fin } = ejecutar(maquina, 50);
    fc.pre(fin?.tipo === 'se-repite');
    let actual = empezar(maquina);
    const notas = [nota(actual)];
    while (actual.paso < fin.hasta) {
      actual = darPaso(actual);
      notas.push(nota(actual));
    }
    expect(notas[fin.desde]).toBe(notas[fin.hasta]);
  });

  test.prop([maquinasQueVuelven])('si un estado se repite pronto, acaba descubriéndolo', (maquina) => {
    let actual = empezar(maquina);
    const notas = new Set<string>();
    while (actual.fin === null && actual.paso < 12 && !notas.has(nota(actual))) {
      notas.add(nota(actual));
      actual = darPaso(actual);
    }
    fc.pre(actual.fin === null && notas.has(nota(actual)));
    expect(ejecutar(maquina, 60).fin?.tipo).toBe('se-repite');
  });
});
