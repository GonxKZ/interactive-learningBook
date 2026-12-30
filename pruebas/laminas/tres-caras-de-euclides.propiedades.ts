import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { contar } from '#contenido/laminas/lam-tres-caras-de-euclides/casos.ts';
import type { Estado } from '#contenido/laminas/lam-tres-caras-de-euclides/casos.ts';
import lamina from '#contenido/laminas/lam-tres-caras-de-euclides/lamina.ts';
import { montaje } from '#contenido/laminas/lam-tres-caras-de-euclides/montaje.ts';

const TOPE = 9999;
const numero = fc.oneof(
  { weight: 6, arbitrary: fc.integer({ min: -TOPE, max: TOPE }) },
  { weight: 3, arbitrary: fc.integer({ min: -30, max: 30 }) },
  { weight: 1, arbitrary: fc.constantFrom(0, 1, -1, TOPE, -TOPE) },
);
/** Dos números cualesquiera, los dos iguales, o la pareja que más vueltas da con cuatro cifras. */
const pareja = fc.oneof(
  { weight: 8, arbitrary: fc.tuple(numero, numero) },
  { weight: 1, arbitrary: numero.map((uno) => [uno, uno] as const) },
  {
    weight: 1,
    arbitrary: fc.constantFrom(
      [6765, 4181] as const,
      [4181, 6765] as const,
      [-6765, 4181] as const,
      [6765, -4181] as const,
      [-6765, -4181] as const,
      [0, 0] as const,
    ),
  },
);

/** Lo que hace el programa en C, con enteros que no pierden nada: las parejas que hay cada vez que mira `b`. */
function alMirarB(a: number, b: number): readonly (readonly [number, number])[] {
  let [primero, segundo] = [BigInt(a), BigInt(b)];
  const vistas = [[a, b] as const];
  while (segundo !== 0n) {
    [primero, segundo] = [segundo, primero % segundo];
    vistas.push([Number(primero), Number(segundo)]);
  }
  return vistas;
}

/** El mayor número que divide a los dos, buscándolo desde arriba. Con dos ceros no hay ninguno. */
function mayorDivisor(a: number, b: number): number {
  const [uno, otro] = [Math.abs(a), Math.abs(b)];
  let cual = Math.min(uno === 0 ? otro : uno, otro === 0 ? uno : otro);
  while (cual > 0 && (uno % cual !== 0 || otro % cual !== 0)) cual -= 1;
  return cual;
}

/** Un número como va en los papeles del dibujo. */
const enElPapel = (numero: number): string => String(numero).replace('-', '−');
/** Los renglones de las dos etiquetas de la flecha que vuelve: los tres de la condición y los tres de lo que cambia. */
const loQueLleva = (estado: Estado): readonly string[] =>
  ['dibujo/vuelta/guarda', 'dibujo/vuelta/accion'].flatMap((id) =>
    montaje(estado).solidos.flatMap((solido) =>
      solido.id === id && solido.forma === 'hoja'
        ? (solido.hoja.impresos ?? []).map(({ texto }) => texto)
        : [],
    ),
  );

const estados = (a: number, b: number): readonly Estado[] =>
  contar({ a, b }).pasos.map(({ estado }) => estado);
/** Sin las que se repiten seguidas: en varios pasos de una misma vuelta se ven los mismos números. */
const cambios = <Uno>(todos: readonly Uno[]): readonly Uno[] =>
  todos.filter((uno, i) => JSON.stringify(uno) !== JSON.stringify(todos[i - 1]));

describe('la cuenta con los números que ponga quien lee', () => {
  it('por la burbuja y por la memoria pasan las mismas parejas que por el programa', () => {
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        const suyas = alMirarB(a, b);
        const [enLaBurbuja, enLaMemoria] = [
          estados(a, b).map(({ pareja: dos }) => dos),
          estados(a, b).map(({ memoria }) => [memoria.a?.vale, memoria.b?.vale]),
        ];
        expect(cambios(enLaBurbuja)).toEqual(suyas);
        expect(cambios(enLaMemoria)).toEqual(suyas);
      }),
    );
  });

  it('contesta el mayor número que divide a los dos, quizá con un signo menos, y lo dice', () => {
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        const { titulo, pasos } = contar({ a, b });
        const { estado, texto } = pasos.at(-1) ?? pasos[0];
        const sale = estado.respuesta ?? Number.NaN;
        expect(estado.devuelve).toBe(sale);
        const mayor = mayorDivisor(a, b);
        expect(Math.abs(sale)).toBe(mayor);
        // Un −0 se escribiría con su signo menos, y en C no existe.
        expect(Object.is(sale, -0)).toBe(false);
        expect(titulo).toContain(` a ${String(sale).replace('-', '−')}`);
        expect(texto).toContain(
          sale < 0 ? `El máximo común divisor es ${String(mayor)}, y se ha` : String(sale),
        );
        // Con un 0 de segundo, las palabras se quedan sin instrucciones.
        expect(texto.startsWith('El dibujo y el programa contestan')).toBe(b === 0);
      }),
    );
  });

  it('la flecha que vuelve lleva escrita una vuelta que se da, y si se acaba de dar, con la pareja que hay', () => {
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        const suyas = alMirarB(a, b).map((dos) => dos.map(enElPapel).join(', '));
        for (const estado of estados(a, b)) {
          const [, mira = '', sePuede, , , deja = ''] = loQueLleva(estado);
          const hay = estado.pareja.map(enElPapel).join(', ');
          const cual = suyas.indexOf(hay);
          expect(sePuede).toBe(mira === '0 ≠ 0' ? 'no' : 'sí');
          if (deja === '') expect([sePuede, cual]).toEqual(['no', suyas.length - 1]);
          else {
            expect([hay, suyas[cual + 1]]).toContain(deja);
            expect(mira).toBe(`${deja.split(', ')[0] ?? ''} ≠ 0`);
          }
          if (estado.vueltaDada === true && estado.otraVuelta === undefined) expect(deja).toBe(hay);
        }
      }),
    );
  });

  it('la condición dice que sí mientras en `b` no haya un 0, y una sola vez que no', () => {
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        const todos = estados(a, b);
        for (const { otraVuelta, memoria } of todos)
          if (otraVuelta !== undefined) expect(otraVuelta).toBe(memoria.b?.vale !== 0);
        // Con el no se sale del bucle, y ya no se vuelve a mirar.
        const primerNo = todos.findIndex(({ otraVuelta }) => otraVuelta === false);
        expect(todos.slice(primerNo).every(({ otraVuelta }) => otraVuelta === false)).toBe(true);
        expect(todos.length - primerNo).toBe(2);
      }),
    );
  });

  it('las filas de la hoja son divisiones bien hechas, y cada una empieza con lo que deja la de antes', () => {
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        for (const { filas } of estados(a, b)) {
          expect(filas[0]).toMatchObject({ primero: a, segundo: b });
          for (const [i, { primero, segundo, division }] of filas.entries()) {
            if (division === 'no se puede') expect([segundo, filas.length]).toEqual([0, 1]);
            else if (division !== undefined) {
              const { cabe, sobra } = division;
              expect(segundo * cabe + sobra).toBe(primero);
              expect(Math.abs(sobra)).toBeLessThan(Math.abs(segundo));
              const debajo = filas[i + 1];
              if (debajo !== undefined) expect(debajo).toMatchObject({ primero: segundo, segundo: sobra });
            }
          }
        }
      }),
    );
  });

  it('una ficha lleva siempre el mismo número, y en un sitio no hay dos', () => {
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        const lleva = new Map<string, number>();
        for (const { memoria } of estados(a, b)) {
          const fichas = [memoria.a, memoria.b, memoria.resto].flatMap((una) => una ?? []);
          expect(new Set(fichas.map(({ ficha }) => ficha)).size).toBe(fichas.length);
          for (const { ficha, vale } of fichas) {
            expect(lleva.get(ficha) ?? vale).toBe(vale);
            lleva.set(ficha, vale);
          }
        }
      }),
    );
  });

  it('cada paso habla de una pieza que existe, y las que hay que ver a la vez, también', () => {
    const piezas = new Set(lamina.piezas.map(({ id }) => id));
    fc.assert(
      fc.property(pareja, ([a, b]) => {
        for (const { pieza, aLaVista = [], texto } of contar({ a, b }).pasos) {
          for (const una of [pieza, ...aLaVista]) expect(piezas).toContain(una);
          expect(aLaVista).not.toContain(pieza);
          expect(texto).not.toMatch(/NaN|undefined|-\d|\d\. −?\d|Otra vuelta/u);
        }
      }),
    );
  });
});
