import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { paradasCon } from './con-otros-numeros.ts';
import type { Parada } from './recorrido.ts';

const PIEZAS = ['a', 'b', 'c'] as const;
const parada = (pieza: string, distancia: number): Parada => ({
  pieza,
  nivel: 0,
  pose: { mira: [0, 0, 0], distancia, grados: 0, altura: 0 },
});
/** Una parada por paso, cada una desde una distancia distinta para poder distinguirlas. */
const deUnCaso = (piezas: readonly string[]): readonly Parada[] =>
  piezas.map((pieza, i) => parada(pieza, i + 1));
const pasos = (piezas: readonly string[]) => piezas.map((pieza) => ({ pieza, texto: '' }));
const SUELTAS = PIEZAS.map((pieza, i) => parada(pieza, 100 + i));
const desde = (paradas: readonly Parada[]) => paradas.map(({ pose }) => pose?.distancia);

const camino = fc.array(fc.constantFrom(...PIEZAS), { maxLength: 30 });

describe('desde dónde se mira cada paso cuando hay otros números', () => {
  it('con los mismos pasos, desde donde se miraban en el libro', () => {
    fc.assert(
      fc.property(camino, (suyo) => {
        const delLibro = deUnCaso(suyo);
        expect(paradasCon(pasos(suyo), delLibro, SUELTAS)).toEqual(delLibro);
      }),
    );
  });

  it('hay una parada por paso, y es de la pieza de la que habla', () => {
    fc.assert(
      fc.property(camino, camino, (delLibro, nuevo) => {
        const paradas = paradasCon(pasos(nuevo), deUnCaso(delLibro), SUELTAS);
        expect(paradas.map(({ pieza }) => pieza)).toEqual(nuevo);
      }),
    );
  });

  it('dar más vueltas no cambia desde dónde se miran las primeras', () => {
    fc.assert(
      fc.property(camino, camino, camino, (delLibro, nuevo, mas) => {
        const corto = desde(paradasCon(pasos(nuevo), deUnCaso(delLibro), SUELTAS));
        const largo = desde(paradasCon(pasos([...nuevo, ...mas]), deUnCaso(delLibro), SUELTAS));
        expect(largo.slice(0, corto.length)).toEqual(corto);
      }),
    );
  });
});

describe('una pieza a la que se vuelve', () => {
  it('se mira la primera vez, la segunda y, de ahí en adelante, desde la última que hay', () => {
    const paradas = paradasCon(pasos(['a', 'b', 'a', 'a', 'a']), deUnCaso(['a', 'a', 'b']), SUELTAS);
    expect(desde(paradas)).toEqual([1, 3, 2, 2, 2]);
  });

  it('si en el libro no salía, desde donde se mira al tocarla', () => {
    expect(desde(paradasCon(pasos(['a', 'c']), deUnCaso(['a']), SUELTAS))).toEqual([1, 102]);
  });

  it('si no hay desde dónde mirarla, es un error', () => {
    expect(() => paradasCon(pasos(['d']), deUnCaso(['a']), SUELTAS)).toThrow('desde dónde se mira «d»');
  });
});
