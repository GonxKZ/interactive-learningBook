import { fc, test } from '@fast-check/vitest';
import { describe, expect } from 'vitest';
import { altura, cumpleSusReglas, enOrden, insertar, pisosComoMucho, quitar } from './arbol.ts';
import type { Arbol, Retoque } from './arbol.ts';

const claves = fc.array(fc.integer({ min: 0, max: 50 }), { maxLength: 60 });
const alFinal = (retoques: readonly Retoque<number>[], si: Arbol<number>): Arbol<number> => {
  const ultimo = retoques.at(-1);
  return ultimo === undefined ? si : ultimo.arbol;
};
/** Cada una lleva como valor el puesto en que ha entrado. */
const plantar = (lista: readonly number[]): Arbol<number> =>
  lista.reduce<Arbol<number>>((arbol, clave, lugar) => alFinal(insertar(arbol, clave, lugar), arbol), null);
const valores = (arbol: Arbol<number>): readonly number[] => enOrden(arbol).map(({ valor }) => valor);

describe('un árbol rojinegro', () => {
  test.prop([claves])('guarda todo lo que se mete, por orden', (lista) => {
    const dentro = enOrden(plantar(lista));
    expect(dentro.map(({ clave }) => clave)).toEqual([...lista].sort((a, b) => a - b));
  });

  test.prop([claves])('con la misma clave respeta el orden de llegada', (lista) => {
    const dentro = enOrden(plantar(lista));
    dentro.forEach(({ clave, valor }, lugar) => {
      const siguiente = dentro[lugar + 1];
      if (siguiente?.clave === clave) expect(valor).toBeLessThan(siguiente.valor);
    });
  });

  test.prop([claves, fc.infiniteStream(fc.nat())])(
    'cumple sus reglas y no pasa de alto se meta lo que se meta y se saque a quien se saque',
    (lista, azar) => {
      let arbol: Arbol<number> = null;
      const dentro: number[] = [];
      for (const [lugar, clave] of lista.entries()) {
        const saca = dentro.length > 0 && Number(azar.next().value) % 3 === 0;
        if (saca) {
          const [quien = 0] = dentro.splice(Number(azar.next().value) % dentro.length, 1);
          arbol = alFinal(quitar(arbol, quien), arbol);
        } else {
          arbol = alFinal(insertar(arbol, clave, lugar), arbol);
          dentro.push(lugar);
        }
        expect(cumpleSusReglas(arbol)).toBe(true);
        expect([...valores(arbol)].sort((a, b) => a - b)).toEqual([...dentro].sort((a, b) => a - b));
        expect(altura(arbol)).toBeLessThanOrEqual(pisosComoMucho(dentro.length));
      }
    },
  );

  test.prop([claves.filter(({ length }) => length > 0), fc.nat()])(
    'al girar y al pintar no cambia el orden, y solo el primer retoque mete o saca',
    (lista, cual) => {
      const arbol = plantar(lista);
      const quien = cual % lista.length;
      for (const [retoques, primero] of [
        [quitar(arbol, quien), 'sale'],
        [insertar(arbol, cual % 50, -1), 'entra'],
      ] as const) {
        expect(retoques[0]?.que).toBe(primero);
        const orden = valores(retoques[0]?.arbol ?? null);
        for (const { que, arbol: despues } of retoques.slice(1)) {
          expect(['gira', 'pinta']).toContain(que);
          expect(valores(despues)).toEqual(orden);
        }
      }
    },
  );
});
