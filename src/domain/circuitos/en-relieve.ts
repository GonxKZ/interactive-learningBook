/**
 * Los circuitos del libro, levantados del papel.
 *
 * Un esquema no tiene cuerpo, así que las puertas son de cartulina, y lo que las une son hilos de cobre que llevan
 * luz cuando valen 1. Las medidas son del dibujo: aquí no hay nada a escala.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Hoja, Solido, V3 } from '../montaje/montaje.ts';

/** Punto del plano en el que se apoya el circuito: x hacia la derecha, z hacia quien mira. */
export type Punto = readonly [x: number, z: number];

/** Lo que comparten los sólidos de una misma pieza. */
export type DeQuien = Pick<Solido, 'aparte' | 'pieza' | 'turno'>;

const MITAD = 2.2;
const RECTO = 2.6;
const TROZOS = 12;

/** La silueta de una NAND: recta por donde entra y redonda por donde sale. */
const SILUETA: Hoja = {
  contorno: [
    [-RECTO, -MITAD],
    [0, -MITAD],
    ...Array.from({ length: TROZOS - 1 }, (_, i): Punto => {
      const angulo = (Math.PI * (i + 1)) / TROZOS - Math.PI / 2;
      return [MITAD * Math.cos(angulo), MITAD * Math.sin(angulo)];
    }),
    [0, MITAD],
    [-RECTO, MITAD],
  ],
};

/** Dónde se enganchan los cables de una NAND puesta en `en`. */
export const patas = ([x, z]: Punto): { readonly arriba: Punto; readonly abajo: Punto; readonly sale: Punto } => ({
  arriba: [x - RECTO, z - MITAD / 2],
  abajo: [x - RECTO, z + MITAD / 2],
  sale: [x + MITAD + 0.9, z],
});

/** Una NAND de cartulina, con su burbuja en la salida. La burbuja se enciende si la puerta da un 1. */
export function puerta(id: string, [x, z]: Punto, altura: number, da: number, quien: DeQuien): readonly Solido[] {
  return [
    {
      ...quien,
      id,
      forma: 'hoja',
      en: [x, altura, z],
      hoja: { ...SILUETA, impresos: [{ texto: 'NAND', en: [-0.4, 0], cuerpo: 0.9 }] },
      grosor: 0.35,
      material: 'carton',
    },
    {
      ...quien,
      id: `${id}-burbuja`,
      forma: 'esfera',
      en: [x + MITAD + 0.45, altura - 0.25, z],
      mide: [0.9, 0.9, 0.9],
      material: 'papel',
      luz: da,
    },
  ];
}

/** Un cable que pasa por varios puntos, con una bolita de soldadura en cada esquina. */
export function cable(
  id: string,
  puntos: readonly V3[],
  vale: number,
  quien: DeQuien,
  { arco = 0, radio = 0.16 }: { readonly arco?: number; readonly radio?: number } = {},
): readonly Solido[] {
  return puntos.slice(1).flatMap((hasta, i): readonly Solido[] => {
    const en = puntos[i] ?? hasta;
    const tramo: Solido = {
      ...quien,
      id: `${id}-${i}`,
      forma: 'hilo',
      en,
      hasta,
      radio,
      material: 'cobre',
      luz: vale,
      ...(arco !== 0 && { arco }),
    };
    if (i === 0) return [tramo];
    const lado = radio * 2.6;
    return [
      tramo,
      {
        ...quien,
        id: `${id}-codo-${i}`,
        forma: 'esfera',
        en: [en[0], en[1] - lado / 2, en[2]],
        mide: [lado, lado, lado],
        material: 'cobre',
        luz: vale,
      },
    ];
  });
}

/** Una tira de casillas con las cifras de un número, la de más peso a la izquierda. */
export function cifras(
  id: string,
  { valor, cuantas, en, casilla }: {
    readonly valor: number;
    readonly cuantas: number;
    /** Centro de la base de la tira. */
    readonly en: V3;
    readonly casilla: number;
  },
  quien: DeQuien,
): Solido {
  const [x, y, z] = en;
  return {
    ...quien,
    id,
    forma: 'caja',
    en: [x - (casilla * (cuantas - 1)) / 2, y, z],
    mide: [casilla * 0.84, casilla * 0.3, casilla * 0.84],
    material: 'papel',
    copias: {
      cuantas: [cuantas, 1, 1],
      paso: [casilla, 1, 1],
      luces: Uint8Array.from({ length: cuantas }, (_, i) =>
        Math.floor(valor / 2 ** (cuantas - 1 - i)) % 2 === 1 ? 255 : 0,
      ),
      // El motor vuelve a leer las luces cuando cambia la edición, y el propio número sirve de edición.
      edicion: valor,
    },
  };
}
