/**
 * Detrás está la L2, que es una para todos, con el cerrojo y el total. Delante, los dos SM, y cada uno tiene en su L1 una
 * copia del total. La llave dice quién tiene el cerrojo, y los hilos, de dónde se lee y adónde se escribe.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Quien = 'a' | 'b';

export interface Estado {
  /** Lo que vale el total en la L2, y la copia que tiene cada SM en su L1. Sin número, no hay copia. */
  readonly total: number;
  readonly copias: Readonly<Record<Quien, number | null>>;
  /** Quién tiene la llave del cerrojo. */
  readonly llave: Quien | null;
  /** La suma que acaba de hacer cada hilo. */
  readonly sumas?: Partial<Readonly<Record<Quien, string>>>;
  /** El botón de tirar las copias, apretado. */
  readonly tira?: boolean;
  /** Los caminos que se están usando. */
  readonly lee?: Quien;
  readonly escribe?: Quien;
  readonly trae?: Quien;
  readonly luces: readonly string[];
}

export const REPOSO: Estado = { total: 41, copias: { a: 41, b: 41 }, llave: null, luces: [] };
/** A ya ha escrito su 42 y ha soltado el cerrojo. */
const TRAS_A: Estado = { ...REPOSO, total: 42, copias: { a: 42, b: 41 } };

export const estadoDelPaso = pasosDe<Estado>({
  'se-pierde-una': [
    { ...REPOSO, luces: ['l2/total'] },
    { ...REPOSO, llave: 'a', sumas: { a: '41 + 1 = 42' }, lee: 'a', luces: ['sm-a/hilo'] },
    { ...TRAS_A, llave: 'a', sumas: { a: '41 + 1 = 42' }, escribe: 'a', luces: ['l2/total'] },
    { ...TRAS_A, llave: 'b', luces: ['l2/cerrojo'] },
    { ...TRAS_A, llave: 'b', lee: 'b', luces: ['sm-b/copia'] },
    { ...TRAS_A, llave: 'b', sumas: { b: '41 + 1 = 42' }, luces: ['sm-b/hilo'] },
    {
      ...TRAS_A,
      copias: { a: 42, b: 42 },
      llave: 'b',
      sumas: { b: '41 + 1 = 42' },
      escribe: 'b',
      luces: ['l2/total'],
    },
  ],
  'con-acquire': [
    { ...TRAS_A, luces: ['l2/total'] },
    { ...TRAS_A, llave: 'b', luces: ['sm-b/hilo'] },
    { ...TRAS_A, copias: { a: 42, b: null }, llave: 'b', tira: true, luces: ['sm-b/vaciar'] },
    { ...TRAS_A, copias: { a: 42, b: 42 }, llave: 'b', trae: 'b', luces: ['l2/total'] },
    {
      ...TRAS_A,
      total: 43,
      copias: { a: 42, b: 43 },
      llave: 'b',
      sumas: { b: '42 + 1 = 43' },
      escribe: 'b',
      luces: ['sm-b/hilo'],
    },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SM = { ancho: 18, fondo: 10.6, z: 2.3, x: 9.5, alto: 0.5 } as const;
const L2 = { z: -7.6, ancho: 37, fondo: 5.4, alto: 0.9 } as const;
const CERROJO = -4.4;
const TOTAL = 7.6;
const FILA = { l1: -0.2, hilo: 5.2 } as const;
/** Lo de cada SM, contado desde su centro. La copia de cada uno queda hacia el lado de la L2 en que está el total. */
const L1 = { x: -3.9, ancho: 9, fondo: 4.6 } as const;
/** Los letreros de al lado de la L1, con un pasillo en medio por el que pasa un hilo. */
const LETRERO = { desde: 4.6, ancho: 7.8 } as const;
/** Lo que se aparta la copia para que se lea el nombre de la caché. */
const COPIA = 1.05;
const CELDA = { mide: [7.4, 1.1, 3.8] } as const;

const lado = (quien: Quien): number => (quien === 'a' ? -SM.x : SM.x);
const luzDe = ({ luces }: Estado, pieza: string): number => (luces.includes(pieza) ? 1 : 0);

const ARRIBA = { aparte: [0, 1.4, 0], turno: 0.5 } as const;

/** Una variable: su nombre y, debajo, lo que vale. */
const variable = (id: string, pieza: string, en: V3, nombre: string, vale: string, mas: Mas): Solido =>
  caja(id, pieza, en, CELDA.mide, 'papel', {
    ...ARRIBA,
    ...mas,
    impresos: [
      letra(nombre, 1.25, [0, -0.95], { letra: 'interfaz' }),
      ...(vale === '' ? [] : [letra(vale, 1.9, [0, 0.75])]),
    ],
  });

function l2(estado: Estado): readonly Solido[] {
  return [
    caja('l2', 'l2', [0, 0, L2.z], [L2.ancho, L2.alto, L2.fondo], 'aluminio', {
      impresos: [letra('L2', 2.2, [-L2.ancho / 2 + 4, 0], { letra: 'interfaz' })],
    }),
    variable(
      'cerrojo',
      'l2/cerrojo',
      [CERROJO, L2.alto, L2.z],
      'cerrojo',
      estado.llave === null ? '0' : '1',
      {
        luz: luzDe(estado, 'l2/cerrojo'),
      },
    ),
    variable('total', 'l2/total', [TOTAL, L2.alto, L2.z], 'total', String(estado.total), {
      luz: luzDe(estado, 'l2/total'),
    }),
  ];
}

/** La llave del cerrojo: al lado de él si está libre, y si no, con quien la tiene. */
function llave({ llave: de, luces }: Estado): readonly Solido[] {
  const [x, y, z]: V3 =
    de === null ? [CERROJO - 6.4, L2.alto, L2.z] : [lado(de) - SM.ancho / 2 + 3.9, SM.alto, FILA.hilo - 0.1];
  const comun = {
    pieza: 'l2/cerrojo',
    material: 'oro',
    tono: 0.25,
    luz: luces.includes('l2/cerrojo') ? 1 : 0,
    ...ARRIBA,
  } as const;
  return [
    { ...comun, id: 'llave/ojo', forma: 'cilindro', en: [x - 0.8, y, z], mide: [1.5, 0.5, 1.5] },
    { ...comun, id: 'llave/canon', forma: 'caja', en: [x + 0.7, y, z], mide: [1.9, 0.5, 0.42] },
    { ...comun, id: 'llave/diente', forma: 'caja', en: [x + 1.35, y, z + 0.4], mide: [0.45, 0.5, 0.6] },
  ];
}

function sm(quien: Quien, estado: Estado): readonly Solido[] {
  const x = lado(quien);
  const pieza = `sm-${quien}`;
  const { copias, sumas = {}, total } = estado;
  const copia = copias[quien];
  const suma = sumas[quien] ?? '';
  const nombre = quien.toUpperCase();
  const luzDelHilo = luzDe(estado, `${pieza}/hilo`);
  return [
    caja(pieza, pieza, [x, 0, SM.z], [SM.ancho, SM.alto, SM.fondo], 'laca'),
    caja(
      `${pieza}/nombre`,
      pieza,
      [x + L1.x + L1.ancho / 2 + LETRERO.desde, SM.alto, FILA.l1 - 1.4],
      [LETRERO.ancho, 0.2, 1.8],
      'papel',
      {
        ...ARRIBA,
        impresos: [letra(`SM de ${nombre}`, 1.3, [0, 0], { letra: 'interfaz' })],
      },
    ),
    caja(
      `${pieza}/l1`,
      `${pieza}/copia`,
      [x + L1.x, SM.alto, FILA.l1],
      [L1.ancho, 0.5, L1.fondo],
      'aluminio',
      {
        impresos: [letra('L1', 1.4, [-L1.ancho / 2 + 1.15, 0], { letra: 'interfaz' })],
      },
    ),
    ...(copia === null
      ? []
      : [
          caja(
            `${pieza}/copia`,
            `${pieza}/copia`,
            [x + L1.x + COPIA, SM.alto + 0.5, FILA.l1],
            [6.2, 0.6, 3.8],
            'papel',
            {
              ...ARRIBA,
              // La que ya no dice lo mismo que la L2 se ve más oscura.
              tono: copia === total ? 0 : -0.35,
              luz: luzDe(estado, `${pieza}/copia`),
              impresos: [
                letra('total', 1.25, [0, -0.95], { letra: 'interfaz' }),
                letra(String(copia), 1.9, [0, 0.75]),
              ],
            },
          ),
        ]),
    {
      id: `${pieza}/cuerpo`,
      pieza: `${pieza}/hilo`,
      forma: 'cilindro',
      en: [x - SM.ancho / 2 + 1.6, SM.alto, FILA.hilo],
      mide: [1.6, 1.6, 1.6],
      material: 'papel',
      luz: luzDelHilo,
      ...ARRIBA,
    },
    {
      id: `${pieza}/cabeza`,
      pieza: `${pieza}/hilo`,
      forma: 'esfera',
      en: [x - SM.ancho / 2 + 1.6, SM.alto + 1.5, FILA.hilo],
      mide: [1.4, 1.4, 1.4],
      material: 'papel',
      luz: luzDelHilo,
      ...ARRIBA,
    },
    caja(`${pieza}/suma`, `${pieza}/hilo`, [x + 3.1, SM.alto, FILA.hilo], [10.6, 0.45, 2.3], 'papel', {
      ...ARRIBA,
      luz: luzDelHilo,
      impresos: [
        suma === '' ? letra(`hilo de ${nombre}`, 1.35, [0, 0], { letra: 'interfaz' }) : letra(suma, 1.35),
      ],
    }),
  ];
}

/** El botón que da por malo todo lo que hay en la L1 de B. */
function vaciar(estado: Estado): readonly Solido[] {
  const x = lado('b') + L1.x + L1.ancho / 2 + LETRERO.desde;
  const luz = luzDe(estado, 'sm-b/vaciar');
  const { tira = false } = estado;
  return [
    caja('vaciar', 'sm-b/vaciar', [x, SM.alto, FILA.l1 + 1.1], [LETRERO.ancho, 0.35, 2.2], 'carton', {
      luz,
      ...ARRIBA,
      impresos: [letra('CCTL.IVALL', 1.2, [0, 0])],
    }),
    {
      id: 'vaciar/boton',
      pieza: 'sm-b/vaciar',
      forma: 'cilindro',
      en: [x, SM.alto, FILA.l1 + 3],
      mide: [1.4, tira ? 0.3 : 0.9, 1.4],
      material: 'cobre',
      luz,
      ...ARRIBA,
    },
  ];
}

/** Los hilos salen del canto de cada tarjeta y pasan entre los letreros, para no taparlos. */
function hilos({ lee, escribe, trae }: Estado): readonly Solido[] {
  const [ancho, grosor, fondo] = CELDA.mide;
  const copia = (quien: Quien, hacia: -1 | 1): V3 => [
    lado(quien) + L1.x + COPIA,
    SM.alto + 0.8,
    FILA.l1 + (hacia * fondo) / 2,
  ];
  const encimaDelHilo = SM.alto + 0.45;
  return [
    ...(lee === undefined
      ? []
      : flecha(
          `lee-${lee}`,
          `sm-${lee}/hilo`,
          copia(lee, 1),
          [lado(lee) - 1, encimaDelHilo, FILA.hilo - 0.9],
          { arco: 0.6, radio: 0.16 },
        )),
    ...(escribe === undefined
      ? []
      : flecha(
          `escribe-${escribe}`,
          'l2/total',
          [lado(escribe) + (escribe === 'a' ? 6.4 : 0.85), encimaDelHilo, FILA.hilo - 0.9],
          [TOTAL + ((escribe === 'a' ? -1 : 1) * ancho) / 2, L2.alto + grosor / 2, L2.z + 0.4],
          { arco: 1.4, radio: 0.16 },
        )),
    ...(trae === undefined
      ? []
      : flecha(
          `trae-${trae}`,
          'l2/total',
          [TOTAL - 0.6, L2.alto + grosor / 2, L2.z + fondo / 2],
          copia(trae, -1),
          { arco: 1, radio: 0.16 },
        )),
  ];
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...l2(estado),
  ...sm('a', estado),
  ...sm('b', estado),
  ...vaciar(estado),
  ...llave(estado),
  ...hilos(estado),
];

const MIRAR = { grados: -10, altura: 47 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
