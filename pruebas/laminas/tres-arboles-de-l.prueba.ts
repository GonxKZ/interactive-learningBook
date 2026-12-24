/** Los bloques de las tres bandejas suman lo que dice la lámina, y la cuenta que se ve sale bien. */
import { describe, expect, it } from 'vitest';
import lamina from '#contenido/laminas/lam-tres-arboles-de-l/lamina.ts';
import {
  apuntados,
  conObjetos,
  conVariante,
  enElArray,
  estadoDelPaso,
  montaje,
  NODOS,
  REPOSO,
} from '#contenido/laminas/lam-tres-arboles-de-l/montaje.ts';
import type { Estado, Nodo, Trozo } from '#contenido/laminas/lam-tres-arboles-de-l/montaje.ts';

type Manera = (nodo: Nodo) => readonly (readonly Trozo[])[];
const sumar = (numeros: readonly number[]): number => numeros.reduce((suma, uno) => suma + uno, 0);
const bytesDe = (manera: Manera, nodo: Nodo): number =>
  sumar(
    manera(nodo)
      .flat()
      .map(({ bytes }) => bytes),
  );
const MANERAS = { objetos: conObjetos, variante: conVariante, array: enElArray };
const pieza = (cual: string) => lamina.piezas.find(({ id }) => id === cual);
const encendidas = (estado: Estado): readonly string[] =>
  montaje(estado).solidos.flatMap(({ id, luz = 0 }) => (luz > 0.35 ? [id] : []));

describe('en el papel', () => {
  it.each(Object.entries(MANERAS))(
    'los bloques de «%s» suman los bytes de su ficha y de su bandeja',
    (cual, manera) => {
      const bytes = sumar(NODOS.map((nodo) => bytesDe(manera, nodo)));
      expect(pieza(cual)?.cifras).toContainEqual(
        expect.objectContaining({ nombre: 'Bytes pedidos', valor: String(bytes) }),
      );
      const bandeja = montaje(REPOSO).solidos.find(({ id }) => id === `bandeja-${cual}`);
      expect(bandeja?.impresos).toEqual([expect.objectContaining({ texto: `${bytes} bytes` })]);
    },
  );

  it('todos los bloques son de 8 bytes, y lo que no usa un número son 23', () => {
    for (const manera of Object.values(MANERAS))
      for (const nodo of NODOS)
        for (const palabra of manera(nodo)) expect(sumar(palabra.map(({ bytes }) => bytes))).toBe(8);
    const sinUsar = conVariante({ dice: '1', vale: 1 })
      .flat()
      .filter((trozo) => trozo.pieza === 'variante/hueco');
    expect(sumar(sinUsar.map(({ bytes }) => bytes))).toBe(23);
    expect(pieza('variante/hueco')?.cabida).toEqual([{ cuantos: 23, de: 'bytes' }]);
  });

  it('cada signo va detrás de sus dos lados y vale lo que sale de ellos', () => {
    const CUENTAS = new Map<string, (a: number, b: number) => number>([
      ['+', (a, b) => a + b],
      ['−', (a, b) => a - b],
      ['*', (a, b) => a * b],
    ]);
    for (const [sitio, { dice, izquierda, vale }] of NODOS.entries()) {
      const cuenta = CUENTAS.get(dice);
      if (cuenta === undefined || izquierda === undefined) {
        expect(vale).toBe(Number(dice));
        continue;
      }
      expect(izquierda).toBeLessThan(sitio - 1);
      expect(vale).toBe(cuenta(NODOS[izquierda]?.vale ?? NaN, NODOS[sitio - 1]?.vale ?? NaN));
    }
    expect(NODOS.at(-1)?.vale).toBe(-3);
  });
});

describe('al contarlo', () => {
  it.each(
    lamina.recorridos.flatMap(({ id, pasos }) => pasos.map(({ pieza: cual }, paso) => ({ id, paso, cual }))),
  )('en $id, paso $paso, se enciende algo de $cual', ({ id, paso, cual }) => {
    const estado = estadoDelPaso(id, paso);
    const suyos = montaje(estado).solidos.flatMap((solido) => (solido.pieza === cual ? [solido.id] : []));
    expect(encendidas(estado).filter((solido) => suyos.includes(solido))).not.toEqual([]);
  });

  it('en el array van apareciendo los resultados, y al final están los siete', () => {
    const pasos = [0, 1, 2, 3].map((paso) => estadoDelPaso('de-izquierda-a-derecha', paso));
    expect(pasos.map(apuntados)).toEqual([2, 3, 6, 7]);
    expect(apuntados(REPOSO)).toBe(NODOS.length);
    const escritos = montaje(estadoDelPaso('de-izquierda-a-derecha', 2)).solidos.flatMap(
      ({ id, impresos = [] }) => (id.startsWith('resultado-') ? impresos.map(({ texto }) => texto) : []),
    );
    expect(escritos).toEqual(['1', '2', '3', '3', '4', '−1']);
  });
});
