import { describe, expect, it } from 'vitest';
import { TOPE } from '../grabado/letra.ts';
import { tintaDe } from '../grabado/tinta.ts';
import type { Hoja, Impreso, Montaje, Solido, V3 } from '../montaje/montaje.ts';
import { topesDe } from './crecer.ts';
import { topeDe } from './legible.ts';

const TEXTO = 'cuatro';
/** Lo que ocupa a cuerpo 1, a lo ancho y a cada lado de la mitad de su renglón. */
const { ancho, sube, baja } = tintaDe(TEXTO);
/** Lo que se deja libre alrededor, a cuerpo 1. */
const AIRE = 0.04;
/** Lo que tiene que medir de ancho una tarjeta para que su texto quepa a tantas veces su tamaño. */
const anchoPara = (veces: number): number => ancho * veces + 2 * AIRE;

const impreso = (mas: Partial<Impreso> = {}): Impreso => ({ texto: TEXTO, en: [0, 0], cuerpo: 1, ...mas });
const tarjeta = (mide: V3, ...impresos: readonly Impreso[]): Solido => ({
  id: 'tarjeta',
  forma: 'caja',
  en: [0, 0, 0],
  mide,
  material: 'papel',
  impresos: impresos.length === 0 ? [impreso()] : impresos,
});
const montaje = (solidos: readonly Solido[]): Montaje => ({
  metros: 1,
  solidos,
  pose: { mira: [0, 0, 0], distancia: 40, grados: 0, altura: 60 },
});
/** Lo que puede crecer cada texto de un sólido. */
const crecen = (solidos: readonly Solido[], id = 'tarjeta', cuantos = 1): readonly number[] => {
  const topes = topesDe([montaje(solidos)]);
  return Array.from({ length: cuantos }, (_, i) => topeDe(topes, id, i));
};
/** El tope se redondea hacia abajo, a centésimas. */
const casi = (uno: number | undefined, cuanto: number): void => {
  expect(uno).toBeLessThanOrEqual(cuanto + 1e-9);
  expect(uno).toBeGreaterThan(cuanto - 0.02);
};

describe('lo que puede crecer un letrero en su cara', () => {
  it('si le sobra sitio, hasta el tope, y no hace falta apuntarlo', () => {
    const solidos = [tarjeta([8, 1, 4])];
    expect(crecen(solidos)).toEqual([TOPE]);
    expect(topesDe([montaje(solidos)])).toEqual({});
  });

  it('hasta el borde de su tarjeta, y nada si ya llega a él', () => {
    casi(crecen([tarjeta([anchoPara(1.1), 1, 4])])[0], 1.1);
    expect(crecen([tarjeta([anchoPara(1), 1, 4])])).toEqual([1]);
    expect(crecen([tarjeta([ancho * 0.9, 1, 4])])).toEqual([1]);
    // De alto pasa lo mismo. Por arriba sube más de lo que baja por abajo.
    casi(crecen([tarjeta([8, 1, 2 * (sube * 1.1 + AIRE)])])[0], 1.1);
  });

  it('en un cilindro, hasta donde llegan sus esquinas', () => {
    const [x, z] = [(ancho / 2) * 1.1 + AIRE, sube * 1.1 + AIRE];
    const radio = Math.hypot(x, z);
    const moneda = (mide: number): Solido => ({
      ...tarjeta([mide, 1, mide]),
      forma: 'cilindro',
    });
    casi(crecen([moneda(2 * radio)])[0], 1.1);
    expect(crecen([moneda(4 * radio)])).toEqual([TOPE]);
  });

  it('en una hoja, sin salirse del recorte, sin entrar en una ventana y sin llegar a un doblez', () => {
    const hoja = (mas: Partial<Hoja>, medio = 8): Solido => ({
      id: 'tarjeta',
      forma: 'hoja',
      en: [0, 0, 0],
      grosor: 0.1,
      material: 'papel',
      hoja: {
        contorno: [
          [-medio, -8],
          [medio, -8],
          [medio, 8],
          [-medio, 8],
        ],
        impresos: [impreso()],
        ...mas,
      },
    });
    expect(crecen([hoja({})])).toEqual([TOPE]);
    casi(crecen([hoja({}, anchoPara(1.1) / 2)])[0], 1.1);
    const alLado = anchoPara(1.1) / 2;
    const ventana = [
      [alLado, -1],
      [alLado, 1],
      [alLado + 1, 1],
      [alLado + 1, -1],
    ] as const;
    casi(crecen([hoja({ huecos: [ventana] })])[0], 1.1);
    // El doblez ocupa cinco veces lo que el papel de grueso, la mitad a cada lado de su raya.
    const doblez = alLado + (5 * 0.1) / 2;
    casi(crecen([hoja({ pliegues: [{ de: [doblez, 8], a: [doblez, -8], grados: 40 }] })])[0], 1.1);
  });
});

describe('lo que puede crecer un letrero con otros al lado', () => {
  it('hasta donde se tocarían si crecieran los dos', () => {
    // Cada uno crece hacia el otro desde la mitad de su renglón.
    const separados = (baja + sube) * 1.1 + AIRE;
    const dos = [impreso({ en: [0, -1] }), impreso({ en: [0, -1 + separados] })];
    const [uno, otro] = crecen([tarjeta([20, 1, 20], ...dos)], 'tarjeta', 2);
    casi(uno, 1.1);
    expect(otro).toBe(uno);
  });

  it('los del mismo tamaño crecen todos lo mismo, aunque solo uno tenga algo cerca', () => {
    const separados = (baja + sube) * 1.1 + AIRE;
    const tres = [
      impreso({ en: [0, -1] }),
      impreso({ en: [0, -1 + separados] }),
      impreso({ en: [0, 8] }),
      impreso({ en: [0, 14], cuerpo: 2 }),
    ];
    const [uno, dos, lejano, grande] = crecen([tarjeta([40, 1, 40], ...tres)], 'tarjeta', 4);
    casi(uno, 1.1);
    expect([dos, lejano]).toEqual([uno, uno]);
    expect(grande).toBe(TOPE);
  });

  it('una casilla en blanco no le quita sitio a nadie ni necesita ninguno', () => {
    const conBlanco = [impreso(), impreso({ texto: '  ', en: [0, 0.5] })];
    expect(crecen([tarjeta([8, 1, 8], ...conBlanco)], 'tarjeta', 2)).toEqual([TOPE, TOPE]);
  });
});

describe('lo que puede crecer un letrero con algo encima', () => {
  /** Una pieza que pisa la tarjeta y deja libre lo que ocupa su letra a tantas veces su tamaño. */
  const pisa = (veces: number, y: number, mas: Partial<Solido> = {}): Solido => ({
    ...tarjeta([4, 1, 4]),
    id: 'encima',
    en: [(ancho / 2) * veces + 2, y, 0],
    impresos: [],
    ...mas,
  });

  it('hasta la pieza que lo taparía', () => {
    casi(crecen([tarjeta([8, 1, 4]), pisa(1.1, 1)])[0], 1.1);
  });

  it('una que está a su altura o por debajo no lo tapa, y una que está mucho más arriba, tampoco', () => {
    expect(crecen([tarjeta([8, 1, 4]), pisa(1.1, 0)])).toEqual([TOPE]);
    expect(crecen([tarjeta([8, 1, 4]), pisa(1.1, -3)])).toEqual([TOPE]);
    // La cara de la tarjeta está a una unidad, y su letra mide otra.
    casi(crecen([tarjeta([8, 1, 4]), pisa(1.1, 1.9)])[0], 1.1);
    expect(crecen([tarjeta([8, 1, 4]), pisa(1.1, 2.1)])).toEqual([TOPE]);
  });

  it('la que ya lo tapa a su tamaño no cuenta: agrandarlo no lo tapa más', () => {
    expect(crecen([tarjeta([8, 1, 4]), pisa(0.5, 1)])).toEqual([TOPE]);
  });

  it('un hilo que pasa cerca cuenta por donde pasa, y no por la caja en la que cabe', () => {
    const hilo = (en: V3, hasta: V3): Solido => ({
      id: 'hilo',
      forma: 'hilo',
      en,
      hasta,
      radio: 0.05,
      material: 'papel',
    });
    const x = (ancho / 2) * 1.1 + 0.05;
    casi(crecen([tarjeta([8, 1, 4]), hilo([x, 1, -4], [x, 1, 4])])[0], 1.1);
    // En diagonal, la caja del hilo ocupa toda la tarjeta, y él pasa por la esquina.
    expect(crecen([tarjeta([8, 1, 4]), hilo([-4, 1, 1.9], [4, 1, 6])])).toEqual([TOPE]);
  });
});

describe('lo que puede crecer un letrero en toda la lámina', () => {
  it('lo que le deje el paso en el que menos sitio tiene, y lo mismo en todos', () => {
    const suya = tarjeta([8, 1, 4]);
    const ficha = (x: number): Solido => ({
      ...tarjeta([4, 1, 4]),
      id: 'ficha',
      en: [x, 1, 0],
      impresos: [],
    });
    const [cerca, lejos] = [(ancho / 2) * 1.1 + 2, 30];
    const topes = topesDe([lejos, cerca, lejos].map((x) => montaje([suya, ficha(x)])));
    casi(topeDe(topes, 'tarjeta', 0), 1.1);
  });

  it('cuentan también los letreros de las piezas de dentro', () => {
    const dentro = montaje([{ ...tarjeta([anchoPara(1.1), 1, 4]), id: 'pequena' }]);
    const fuera: Montaje = {
      ...montaje([tarjeta([8, 1, 4])]),
      dentro: { pieza: 'tarjeta', en: [0, 0, 0], montaje: dentro },
    };
    casi(topeDe(topesDe([fuera]), 'pequena', 0), 1.1);
  });

  it('en una lámina de la que no se ha mirado nada no crece ninguno', () => {
    expect(topeDe(undefined, 'tarjeta', 0)).toBe(1);
  });
});
