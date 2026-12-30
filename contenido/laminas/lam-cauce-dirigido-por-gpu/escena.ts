/** Lo que vive en la memoria de la tarjeta: la ciudad en planta, las cajas de los grupos y los puntos. */
import { caja } from '#dominio/montaje/formas.ts';
import type { Solido, V3 } from '#dominio/montaje/montaje.ts';
import { SUERTE_DE_CADA_UNO } from './ciudad.ts';
import type { Suerte } from './ciudad.ts';

/* — La ciudad ————————————————————————————————————————————————————————————————————————— */

/** A escala: 50 manzanas de 60 metros por cada lado. */
export const LADO = 12.4;
const MANZANAS = 50;
const MANZANA = LADO / MANZANAS;
const METRO = MANZANA / 60;
/** Cuatro edificios y tres muebles en cada acera. Van seguidos en la lista de objetos. */
const POR_MANZANA = 16;

/** Cuánto se enciende un objeto según lo que le ha pasado en la primera fase, de 0 a 255. */
export const LUZ_DE: Readonly<Record<Suerte, number>> = { fuera: 0, duda: 46, pasa: 255 };

/** La ciudad vista desde arriba, manzana a manzana. Con `probada`, cada una tiene la luz de sus objetos, de media. */
export const ciudad = ([cx, y, cz]: V3, probada: boolean): Solido => ({
  ...caja(
    'ciudad/manzanas',
    'escena/objetos',
    [cx - (LADO - MANZANA) / 2, y, cz - (LADO - MANZANA) / 2],
    // Entre una y otra queda la calle, que mide 16 metros.
    [44 * METRO, 0.12, 44 * METRO],
    'papel',
    { canto: 0.01 },
  ),
  copias: {
    cuantas: [MANZANAS, 1, MANZANAS],
    paso: [MANZANA, 0, MANZANA],
    luces: Uint8Array.from({ length: MANZANAS * MANZANAS }, (_, manzana) =>
      probada
        ? SUERTE_DE_CADA_UNO.slice(manzana * POR_MANZANA, (manzana + 1) * POR_MANZANA).reduce(
            (suma, suerte) => suma + LUZ_DE[suerte] / POR_MANZANA,
            0,
          )
        : 0,
    ),
    edicion: probada ? 1 : 0,
  },
});

/** Dónde está la cámara del fotograma, en metros desde el centro de la ciudad. Mira hacia la derecha. */
const OJO = { x: -10, z: -8 } as const;
/** Es lo único que decide la CPU. */
export const camara = ([cx, y, cz]: V3, luz: number): readonly Solido[] => {
  const [x, z] = [cx + OJO.x * METRO, cz + OJO.z * METRO];
  return [
    caja('camara', 'cpu', [x - 0.42, y, z], [0.7, 0.5, 0.5], 'resina', { luz }),
    {
      id: 'camara/lente',
      pieza: 'cpu',
      forma: 'cilindro',
      en: [x + 0.18, y + 0.25, z],
      mide: [0.36, 0.3, 0.36],
      giro: [0, 0, 90],
      material: 'aluminio',
      luz,
    },
  ];
};

/* — Las mallas ————————————————————————————————————————————————————————————————————————— */

/** Triángulos de cada fachada y del tejado de un edificio, y los de un mueble. */
const CARAS = [160, 160, 160, 160, 60, 100] as const;
export const POR_GRUPO = 128;
/** Cuántos de los 128 triángulos de cada grupo son de verdad. Un grupo no pasa de una cara a otra. */
export const GRUPOS: readonly number[] = CARAS.flatMap((cara) =>
  Array.from({ length: Math.ceil(cara / POR_GRUPO) }, (_, i) => Math.min(POR_GRUPO, cara - i * POR_GRUPO)),
);
/** Los puntos del edificio, cuatro rejillas de 8 × 10 cuadros y una de 5 × 6, y los del mueble, una de 10 × 5. */
export const PUNTOS = { edificio: 4 * 9 * 11 + 6 * 7, mueble: 11 * 6 } as const;

/** Las nueve cajas de un edificio, un poco separadas. Una fachada son dos: de sus diez pisos, ocho y dos. */
export function cajas([x, y, z]: V3): readonly Solido[] {
  const [ancho, alto, grosor] = [2.5, 2.7, 0.18];
  const lejos = ancho / 2 + 0.42;
  const hacia = [[0, 1] as const, [1, 0] as const, [0, -1] as const, [-1, 0] as const];
  return [
    ...hacia.flatMap(([dx, dz], cara) =>
      [
        { trozo: 'baja', desde: 0, mide: alto * 0.8 - 0.12, tono: 0.15, sube: 0 },
        { trozo: 'alta', desde: alto * 0.8, mide: alto * 0.2, tono: -0.25, sube: 0.5 },
      ].map(({ trozo, desde, mide, tono, sube }) =>
        caja(
          `cajas/${String(cara)}/${trozo}`,
          'escena/cajas',
          [x + dx * lejos, y + desde, z + dz * lejos],
          dx === 0 ? [ancho, mide, grosor] : [grosor, mide, ancho],
          'ceramica',
          { tono, aparte: [dx * 0.8, sube, dz * 0.8] },
        ),
      ),
    ),
    caja('cajas/tejado', 'escena/cajas', [x, y + alto + 0.35, z], [ancho, grosor, ancho], 'ceramica', {
      tono: 0.35,
      aparte: [0, 1.2, 0],
    }),
  ];
}

/** Los dos búferes de las mallas. Arriba, un punto por bola. Debajo, una raya por grupo, tan larga como sus triángulos. */
export function puntos([x, y, z]: V3): readonly Solido[] {
  const [largo, bola, porFila] = [5, 0.12, 36];
  const [izquierda, cima] = [x - largo / 2, y + 0.2];
  const bolas = (de: keyof typeof PUNTOS, desde: number, tono: number): Solido => ({
    id: `puntos/${de}`,
    pieza: 'escena/puntos',
    forma: 'nube',
    en: [izquierda + bola / 2, cima + bola / 2, z - 2.3],
    material: 'papel',
    tono,
    diametro: bola,
    puntos: Float32Array.from(
      Array.from({ length: PUNTOS[de] }, (_, i) => desde + i).flatMap((cual) => [
        ((cual % porFila) * largo) / porFila,
        0,
        Math.floor(cual / porFila) * 0.14,
        1,
      ]),
    ),
  });
  return [
    caja('puntos', 'escena/puntos', [x, y, z], [largo + 0.5, 0.2, 5.4], 'resina', { tono: 0.35 }),
    bolas('edificio', 0, 0.2),
    bolas('mueble', PUNTOS.edificio, -0.9),
    ...GRUPOS.flatMap((triangulos, i) => {
      const lleno = (largo * triangulos) / POR_GRUPO;
      const enZ = z - 0.05 + i * 0.265;
      const raya = (
        id: string,
        desde: number,
        hasta: number,
        alto: number,
        tono: number,
      ): readonly Solido[] =>
        hasta === desde
          ? []
          : [
              caja(
                id,
                'escena/puntos',
                [izquierda + (desde + hasta) / 2, cima, enZ],
                [hasta - desde, alto, 0.17],
                'papel',
                { tono },
              ),
            ];
      return [
        ...raya(`indices/${String(i)}`, 0, lleno, 0.12, i === GRUPOS.length - 1 ? -0.9 : 0.2),
        // Lo que falta hasta 128 es el último punto repetido, y no pinta nada.
        ...raya(`indices/${String(i)}/nada`, lleno, largo, 0.03, -1),
      ];
    }),
  ];
}
