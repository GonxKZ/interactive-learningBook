/** Los renglones de un letrero se leen a la vez, en cualquier ventana y desde donde se mire. */
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import { camaraDeEstampa } from '../grabado/geometria.ts';
import { grabar } from '../grabado/grabar.ts';
import { tamanoDeLetra } from '../grabado/letra.ts';
import type { Impreso, Montaje, Pose, Solido, V3 } from '../montaje/montaje.ts';
import { PAPELES } from './estampas.ts';
import type { Tamano } from './estampas.ts';
import {
  altoDeLetra,
  daLaCara,
  desdeQueAncho,
  esquinasDelLetrero,
  LEGIBLE,
  letraMinimaEn,
  letrerosDe,
} from './legible.ts';
import type { Letrero } from './legible.ts';
import { miradaDe } from './llamadas.ts';
import type { Mirada } from './llamadas.ts';

const entre = (min: number, max: number): fc.Arbitrary<number> => fc.double({ min, max, noNaN: true });

/** Una tabla de renglones con el nombre encima, en letra mayor. Puede tener casillas vacías. Cada texto dice algo distinto. */
const impresos: fc.Arbitrary<readonly Impreso[]> = fc
  .record({
    filas: fc.integer({ min: 1, max: 6 }),
    columnas: fc.integer({ min: 1, max: 3 }),
    cuerpo: entre(0.7, 1.4),
    vacias: fc.uniqueArray(fc.nat({ max: 17 }), { maxLength: 12 }),
  })
  .map(({ filas, columnas, cuerpo, vacias }) => [
    { texto: 'Nombre', en: [0, -7.5], cuerpo: cuerpo * 1.5 },
    ...Array.from({ length: filas * columnas }, (_, i): Impreso => {
      const [fila, columna] = [Math.floor(i / columnas), i % columnas];
      return {
        texto: `r${String(fila)}c${String(columna)}`,
        en: [(columna - (columnas - 1) / 2) * 6, -4 + fila * cuerpo * 1.4],
        cuerpo,
      };
    }).filter((_, i) => !vacias.includes(i)),
  ]);

const PLANA: V3 = [22, 1, 22];
const solido: fc.Arbitrary<Solido> = fc.oneof(
  impresos.map((suyos): Solido => ({
    id: 'placa',
    pieza: 'placa',
    forma: 'caja',
    en: [0, 0, 0],
    mide: PLANA,
    material: 'papel',
    impresos: suyos,
  })),
  // Una hoja que se abre: lo de la izquierda queda inclinado.
  fc.tuple(impresos, entre(10, 60)).map(([suyos, grados]): Solido => ({
    id: 'hoja',
    pieza: 'hoja',
    forma: 'hoja',
    en: [0, 0, 0],
    grosor: 0.05,
    material: 'papel',
    hoja: {
      contorno: [
        [-11, -11],
        [11, -11],
        [11, 11],
        [-11, 11],
      ],
      pliegues: [{ de: [-3, 11], a: [-3, -11], grados }],
      impresos: suyos,
    },
  })),
);
const pose: fc.Arbitrary<Pose> = fc.record({
  mira: fc.constant<V3>([0, 0, 0]),
  distancia: entre(36, 90),
  grados: entre(-60, 60),
  altura: entre(20, 90),
});
/** La estampa ancha va de lado a lado del libro abierto, y la estrecha, en una página. */
const ventana: fc.Arbitrary<{ readonly tamano: Tamano; readonly anchura: number }> = fc.oneof(
  fc.record({ tamano: fc.constant<Tamano>('ancho'), anchura: entre(720, 1600) }),
  fc.record({ tamano: fc.constant<Tamano>('estrecho'), anchura: entre(240, 700) }),
);

/** Lo que mide un renglón por su cuenta: de su borde de arriba al de abajo, en ángulo recto con el texto. */
function loQueMide(uno: Letrero, { proyector }: Mirada): number {
  const [abajoDer, arribaDer, abajoIzq, arribaIzq] = esquinasDelLetrero(uno).map(proyector);
  if (abajoDer === undefined || arribaDer === undefined || abajoIzq === undefined || arribaIzq === undefined)
    return 0;
  const [x, y] = [
    abajoDer.x + arribaDer.x - abajoIzq.x - arribaIzq.x,
    abajoDer.y + arribaDer.y - abajoIzq.y - arribaIzq.y,
  ];
  const [u, v] = [
    abajoDer.x + abajoIzq.x - arribaDer.x - arribaIzq.x,
    abajoDer.y + abajoIzq.y - arribaDer.y - arribaIzq.y,
  ];
  return tamanoDeLetra(Math.abs(x * v - y * u) / (2 * Math.hypot(x, y)));
}

/** Los textos que se leen en esa ventana, según `altoDeLetra` y según la estampa. */
function loQueSeLee(
  montaje: Montaje,
  { tamano, anchura }: { readonly tamano: Tamano; readonly anchura: number },
) {
  const papel = PAPELES[tamano];
  const veces = anchura / papel.ancho;
  const mirada = miradaDe(camaraDeEstampa(montaje.pose, papel.ancho, papel.alto));
  const letreros = letrerosDe(montaje.solidos).filter((uno) => daLaCara(uno, mirada));
  const leidos = letreros.filter((uno) => altoDeLetra(uno, mirada) * veces >= letraMinimaEn(anchura) - 1e-9);
  const { svg } = grabar(montaje, {
    ancho: papel.ancho,
    alto: papel.alto,
    titulo: 'Una prueba',
    desdeQueAncho: desdeQueAncho(papel.ancho),
  });
  const impresos = [...svg.matchAll(/<text([^>]*)>([^<]*)<\/text>/gu)]
    .filter(([, atributos = '']) => Number(/data-desde="(\d+)"/u.exec(atributos)?.[1] ?? 0) <= anchura)
    .map(([, , texto = '']) => texto);
  return { mirada, veces, letreros, leidos, impresos };
}

const grupoDe = ({ texto, abajo, normal }: Letrero): string =>
  `${texto === 'Nombre' ? 'nombre' : 'renglones'} ${[...abajo, ...normal].map((n) => n.toFixed(6)).join(' ')}`;

describe('los renglones de un letrero', () => {
  it('salen todos o no sale ninguno, y la estampa enseña los mismos', () => {
    fc.assert(
      fc.property(solido, pose, ventana, (uno, desde, donde) => {
        const montaje: Montaje = { metros: 1, solidos: [uno], pose: desde };
        const { letreros, leidos, impresos: enLaEstampa } = loQueSeLee(montaje, donde);
        for (const suyos of Map.groupBy(letreros, grupoDe).values()) {
          const salen = suyos.filter((renglon) => leidos.includes(renglon));
          expect([0, suyos.length]).toContain(salen.length);
        }
        expect(enLaEstampa.toSorted()).toEqual(leidos.map(({ texto }) => texto).toSorted());
      }),
      { numRuns: 300 },
    );
  });

  it('miden lo que mide el más pequeño de los que hay, y no lo que mediría una casilla vacía', () => {
    fc.assert(
      fc.property(solido, pose, ventana, (uno, desde, donde) => {
        const { mirada, letreros } = loQueSeLee({ metros: 1, solidos: [uno], pose: desde }, donde);
        for (const suyos of Map.groupBy(letreros, grupoDe).values()) {
          const solos = suyos.map((renglon) =>
            altoDeLetra({ ...renglon, extremos: [renglon.centro] }, mirada),
          );
          for (const renglon of suyos)
            expect(altoDeLetra(renglon, mirada)).toBeCloseTo(Math.min(...solos), 6);
        }
      }),
      { numRuns: 300 },
    );
  });

  it('ninguno de los que salen se queda por debajo de la letra que se puede leer', () => {
    fc.assert(
      fc.property(solido, pose, ventana, (uno, desde, donde) => {
        const { mirada, veces, leidos } = loQueSeLee({ metros: 1, solidos: [uno], pose: desde }, donde);
        for (const renglon of leidos)
          expect(loQueMide(renglon, mirada) * veces).toBeGreaterThan(LEGIBLE - 1e-6);
      }),
      { numRuns: 300 },
    );
  });
});
