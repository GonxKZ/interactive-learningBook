/** Lo que hay en la placa es lo que midió el programa del capítulo, y cada momento enseña solo lo que ya ha pasado. */
import { describe, expect, it } from 'vitest';
import { SUERTE_DE_CADA_UNO, VISTA } from '#contenido/laminas/lam-cauce-dirigido-por-gpu/ciudad.ts';
import { GRUPOS, PUNTOS } from '#contenido/laminas/lam-cauce-dirigido-por-gpu/escena.ts';
import {
  DE_UNA_VEZ,
  EN_DUDA,
  EN_FILA,
  SE_DIBUJAN,
} from '#contenido/laminas/lam-cauce-dirigido-por-gpu/listas.ts';
import { estadoDelPaso, montaje, REPOSO } from '#contenido/laminas/lam-cauce-dirigido-por-gpu/montaje.ts';
import { NIVELES } from '#contenido/laminas/lam-cauce-dirigido-por-gpu/pantalla.ts';
import type { Solido } from '#dominio/montaje/montaje.ts';
import resultados from '../../ejemplos/dibujo-dirigido-por-gpu/ciudad/resultados.json';

const salidaDe = (paso: string): string => resultados.pasos.find(({ id }) => id === paso)?.salida ?? '';
const numeros = (linea: string): readonly number[] => (linea.match(/\d+/g) ?? []).map(Number);
const enElPaso = (paso: number): readonly Solido[] =>
  montaje(estadoDelPaso('un-fotograma', paso - 1)).solidos;
const cuantas = ({ copias }: Solido): number => (copias?.cuantas ?? [1, 1, 1]).reduce((a, b) => a * b, 1);
const deLaPieza = (solidos: readonly Solido[], cual: string): readonly Solido[] =>
  solidos.filter(({ pieza }) => pieza === cual);
const escrito = (solidos: readonly Solido[], cual: string): readonly string[] =>
  deLaPieza(solidos, cual).flatMap(({ impresos = [] }) => impresos.map(({ texto }) => texto));

describe('las cifras', () => {
  /** La segunda fila de «quieta»: los grupos de ayer, los que quedan en duda y los nuevos. */
  const [deAyer, enDuda, nuevos] = numeros(/quieta.*/.exec(salidaDe('fotogramas'))?.[0] ?? '');

  it('son las del programa con la cámara quieta', () => {
    expect([SE_DIBUJAN, EN_DUDA, 0]).toEqual([deAyer, enDuda, nuevos]);
    const [objetos, grupos] = numeros(salidaDe('fotogramas'));
    expect([SUERTE_DE_CADA_UNO.length, 120_000]).toEqual([objetos, grupos]);
    const [, , ordenes, bytes] = [0, ...numeros(/grupo a grupo.*/.exec(salidaDe('cuarenta-mil'))?.[0] ?? '')];
    expect(escrito(enElPaso(1), 'cpu')).toEqual(
      expect.arrayContaining([`${String(ordenes)} órdenes`, `${String(bytes)} bytes`]),
    );
  });

  it('un edificio son 700 triángulos en nueve grupos, y un mueble, 100 en uno', () => {
    const [edificio, mueble] = [GRUPOS.slice(0, 9), GRUPOS.slice(9)];
    expect(edificio.reduce((a, b) => a + b, 0)).toBe(700);
    expect(mueble).toEqual([100]);
    const bolas = montaje(REPOSO).solidos.flatMap((uno) =>
      uno.forma === 'nube' ? [uno.puntos.length / 4] : [],
    );
    expect(bolas).toEqual([PUNTOS.edificio, PUNTOS.mueble]);
  });

  it('en cada lista hay tantas rayas como veces 64 apuntes', () => {
    const { solidos } = montaje(REPOSO);
    for (const [cual, cuantos] of [
      ['dudosos', EN_DUDA],
      ['visibles', SE_DIBUJAN],
    ] as const) {
      const rayas = deLaPieza(solidos, cual).filter(({ copias }) => copias !== undefined);
      expect(rayas.reduce((suma, una) => suma + cuantas(una), 0)).toBe(Math.ceil(cuantos / DE_UNA_VEZ));
      for (const una of rayas) expect(una.copias?.cuantas[0]).toBeLessThanOrEqual(EN_FILA);
    }
  });
});

describe('la imagen y la pirámide', () => {
  it('lo que se pinta está entre lo que ha pasado la primera fase', () => {
    // En la imagen, el cero es que no hay nada, y el objeto va con uno más.
    expect(VISTA.filter(({ numero }) => SUERTE_DE_CADA_UNO[numero - 1] !== 'pasa')).toEqual([]);
    expect(VISTA.map(({ lejos }) => lejos)).toEqual(
      VISTA.map(({ lejos }) => lejos).toSorted((a, b) => b - a),
    );
  });

  it('la pirámide tiene los diez tamaños, y cada uno mide la mitad que el anterior', () => {
    const anchos = Array.from({ length: NIVELES }, (_, nivel) => {
      const uno = montaje(REPOSO).solidos.find(({ id }) => id === `piramide/${String(nivel)}`);
      return uno?.forma === 'caja' ? uno.mide[0] : NaN;
    });
    expect(anchos).toEqual(anchos.map((_, nivel) => 8 / 2 ** nivel));
  });
});

describe('cada momento', () => {
  const copias = (paso: number): string | undefined => escrito(enElPaso(paso), 'orden')[1];

  it('la orden dice cero copias hasta que el descarte acaba', () => {
    expect([1, 2, 3, 4, 5].map(copias)).toEqual(['0', '0', '0', '2702', '2702']);
  });

  it('las listas empiezan vacías, y primero se llena la de los dudosos', () => {
    const llenas = (paso: number): readonly string[] =>
      ['dudosos', 'visibles'].filter((cual) =>
        deLaPieza(enElPaso(paso), cual).some(({ copias: c }) => c !== undefined),
      );
    expect([1, 2, 3, 4].map(llenas)).toEqual([[], [], ['dudosos'], ['dudosos', 'visibles']]);
  });

  it('no hay nada pintado hasta la llamada, y el color llega al final', () => {
    const pintado = (paso: number): readonly [number, number] => {
      const solidos = enElPaso(paso);
      return [deLaPieza(solidos, 'imagen').length - 1, deLaPieza(solidos, 'material').length];
    };
    expect(pintado(4)).toEqual([0, 0]);
    expect(pintado(5)[0]).toBeGreaterThanOrEqual(VISTA.length);
    expect(pintado(8)[1]).toBe(0);
    expect(pintado(9)).toEqual([0, pintado(5)[0]]);
  });
});
