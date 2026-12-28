/** Los grupos de la lámina son los del programa: encajan, suman lo que dice y comparten el borde que no se toca. */
import { describe, expect, it } from 'vitest';
import { estadoDelPaso, montaje, REPOSO, verticesDe } from '#contenido/laminas/lam-dag-de-grupos/montaje.ts';
import {
  BORDE_DE_ARRIBA,
  BORDE_DE_LOS_CUATRO,
  BORDES_DE_DENTRO,
  CUATRO,
  EL_QUE_ESTABA_FUERA,
  LOS_DOS,
  LOS_OTROS_DOS,
  NIVEL_DOS,
  RAIZ,
  SUS_VECINOS,
} from '#contenido/laminas/lam-dag-de-grupos/trozo.ts';
import type { Grupo, Vertice } from '#contenido/laminas/lam-dag-de-grupos/trozo.ts';
import resultados from '../../ejemplos/dibujo-dirigido-por-gpu/grafo/resultados.json';

const salidaDe = (paso: string): string => resultados.pasos.find(({ id }) => id === paso)?.salida ?? '';
/** Lo que mide cada nivel en la tabla del capítulo: triángulos repartiendo y grupos. */
const NIVELES = salidaDe('niveles')
  .split('\n')
  .flatMap((fila) => {
    const [nivel, , triangulos, grupos] = fila.trim().split(/\s+/).map(Number);
    return nivel === undefined || triangulos === undefined || Number.isNaN(nivel)
      ? []
      : [{ nivel, triangulos, grupos }];
  });

const divisor = (a: number, b: number): number => (b === 0 ? a : divisor(b, a % b));
const nombre = ([x, y]: Vertice): string => `${String(Math.round(x))},${String(Math.round(y))}`;

/** Las aristas de la malla por las que pasa una línea, sin mirar en qué sentido. */
function aristas(linea: readonly Vertice[], cerrada: boolean): readonly string[] {
  return linea.slice(0, cerrada ? undefined : -1).flatMap((desde, i) => {
    const [ax, ay] = desde.map(Math.round);
    const [bx, by] = (linea[(i + 1) % linea.length] ?? desde).map(Math.round);
    if (ax === undefined || ay === undefined || bx === undefined || by === undefined) return [];
    const pasos = divisor(Math.abs(bx - ax), Math.abs(by - ay));
    const punto = (k: number): Vertice => [ax + ((bx - ax) * k) / pasos, ay + ((by - ay) * k) / pasos];
    return Array.from({ length: pasos }, (_, k) => [nombre(punto(k)), nombre(punto(k + 1))].sort().join(' '));
  });
}
const deTodos = (grupos: readonly Grupo[]): readonly string[] =>
  grupos.flatMap(({ contorno }) => aristas(contorno, true));
const lasDeUnaVez = (lista: readonly string[]): readonly string[] =>
  lista.filter((una) => lista.indexOf(una) === lista.lastIndexOf(una)).sort();
const lasDeDos = (lista: readonly string[]): readonly string[] =>
  [...new Set(lista.filter((una) => lista.indexOf(una) !== lista.lastIndexOf(una)))].sort();
const lineas = (varias: readonly (readonly Vertice[])[], cerradas: boolean): readonly string[] =>
  varias.flatMap((linea) => aristas(linea, cerradas)).sort();

/** Dos triángulos por cada cuadro de la malla que queda dentro. */
const triangulosDe = ({ contorno }: Grupo): number =>
  Math.abs(
    contorno.reduce((suma, [x, y], i) => {
      const [otraX, otraY] = contorno[(i + 1) % contorno.length] ?? [x, y];
      return suma + x * otraY - otraX * y;
    }, 0),
  );

describe('los grupos', () => {
  it('del nivel 0 tienen 128 triángulos cada uno', () => {
    expect([...CUATRO, ...SUS_VECINOS].map(triangulosDe)).toEqual(Array.from({ length: 8 }, () => 128));
  });

  it('los cuatro y los dos que salen de ellos tienen el mismo borde por fuera', () => {
    const borde = lasDeUnaVez(deTodos(CUATRO));
    expect(lasDeUnaVez(deTodos(LOS_DOS))).toEqual(borde);
    expect(lineas(BORDE_DE_LOS_CUATRO, true)).toEqual(borde);
    // Por dentro no: los dos están partidos por otro sitio.
    expect(lineas(BORDES_DE_DENTRO, false)).toEqual(lasDeDos(deTodos(CUATRO)));
    expect(lasDeDos(deTodos(LOS_DOS))).not.toEqual(lasDeDos(deTodos(CUATRO)));
  });

  it('en ese borde no se ha quitado ningún vértice', () => {
    const quedan = new Set(LOS_DOS.flatMap(verticesDe).map(nombre));
    const fijos = new Set(lasDeUnaVez(deTodos(CUATRO)).flatMap((arista) => arista.split(' ')));
    expect([...fijos].filter((uno) => !quedan.has(uno))).toEqual([]);
  });

  it('el borde que abajo estaba por fuera cae arriba entre los cuatro siguientes', () => {
    const cuatro = [...LOS_DOS, ...LOS_OTROS_DOS];
    const borde = lasDeUnaVez(deTodos(cuatro));
    expect(lineas(BORDE_DE_ARRIBA, true)).toEqual(borde);
    expect(lasDeUnaVez(deTodos(NIVEL_DOS))).toEqual(borde);
    const estaba = lineas(EL_QUE_ESTABA_FUERA, false);
    expect(estaba.length).toBeGreaterThan(0);
    expect(lasDeUnaVez(deTodos(CUATRO))).toEqual(expect.arrayContaining([...estaba]));
    expect(lasDeDos(deTodos(cuatro))).toEqual(expect.arrayContaining([...estaba]));
  });

  it('la raíz es una rosquilla cerrada, con una arista por cada dos lados', () => {
    const caras = NIVELES.at(-1)?.triangulos ?? 0;
    expect(RAIZ.aristas).toHaveLength((caras * 3) / 2);
    // En una rosquilla, vértices menos aristas más caras da cero.
    expect(RAIZ.vertices.length - RAIZ.aristas.length + caras).toBe(0);
  });
});

describe('lo que se levanta', () => {
  const { solidos } = montaje(REPOSO);
  const cartel = (id: string) => solidos.find((uno) => uno.id === id)?.impresos?.map(({ texto }) => texto);

  it('cada piso dice los triángulos de su nivel, los que ha contado el programa', () => {
    const cuantos = [0, 1, 2, NIVELES.length - 1].map((cual) => NIVELES[cual]?.triangulos);
    expect([0, 1, 2, 3].map((piso) => cartel(`cartel-${String(piso)}`)?.[0]?.replace(' ', ''))).toEqual(
      cuantos.map(String),
    );
  });

  it('al dibujarse los dos en el sitio de los cuatro, los vecinos no se mueven', () => {
    const corte = montaje(estadoDelPaso('subir-un-nivel', 8)).solidos;
    const enReposo = new Map(solidos.map((uno) => [uno.id, uno.en]));
    for (const { numero } of SUS_VECINOS) {
      const id = `grupo-${String(numero)}`;
      expect(corte.find((uno) => uno.id === id)?.en).toEqual(enReposo.get(id));
    }
    expect(corte.filter(({ id }) => CUATRO.some(({ numero }) => id === `grupo-${String(numero)}`))).toEqual(
      [],
    );
    expect(corte.filter(({ pieza, id }) => pieza === 'arriba/dos' && id.startsWith('grupo-'))).toHaveLength(
      4,
    );
  });
});
