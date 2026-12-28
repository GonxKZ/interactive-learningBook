/**
 * Cinco mesas, una por manera, y en todas lo mismo en la misma fila: lo que hay que darle, cómo busca, lo que encontró y
 * lo que no ve. Lo que se encuentra ha salido de lo que se busca, y en su sitio queda el hueco.
 *
 * Al fondo está lo que se ataca. Lo que hay en la fila de en medio es de cada una: el tablero de los nueve bordes, las
 * veintitrés copias estropeadas, los escalones del fuzzer, los ciento cincuenta programas y el árbol de los estados.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';
import {
  BORDES,
  DISTINTOS,
  HASTA_EL_MALO,
  MUTANTES,
  NO_CAMBIAN,
  PROGRAMAS,
  SIN_MIRAR,
  VIENEN_DE,
} from './datos.ts';

const MANERAS = ['regla', 'mutante', 'fuzzer', 'dos', 'todos'] as const;
type Manera = (typeof MANERAS)[number];
type Que = 'pide' | 'busca' | 've' | 'calla';

export interface Estado {
  /** La pieza de la que se habla. */
  readonly habla?: string;
}
export const REPOSO: Estado = {};
const porTodas = (que: Que): readonly Estado[] => MANERAS.map((cual) => ({ habla: `${cual}/${que}` }));
export const estadoDelPaso = pasosDe<Estado>({
  'que-pide': porTodas('pide'),
  'que-ha-visto': porTodas('ve'),
  'que-no-ve': porTodas('calla'),
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.34;
const MESA = 8.9;
const ENTRE = 0.7;
const xDe = (cual: Manera): number => (MANERAS.indexOf(cual) - 2) * (MESA + ENTRE);
/** Las cuatro filas, de atrás adelante: su centro y su fondo. */
const FILA = {
  pide: { z: -5.2, fondo: 3.1 },
  busca: { z: -0.2, fondo: 6.2 },
  ve: { z: 4.9, fondo: 3.3 },
  calla: { z: 8.6, fondo: 3.1 },
} as const satisfies Record<Que, { readonly z: number; readonly fondo: number }>;
const DETRAS = -8.6;
const DELANTE = 10.5;

const SUBE: Mas = { aparte: [0, 0.8, 0.8], turno: 0.3 };

/** Lo que vale para todo lo de una pieza: si se habla de ella, luce. */
interface Pieza {
  readonly id: string;
  readonly x: number;
  readonly z: number;
  readonly luz: number;
}

/** Una tarjeta de papel con uno o dos renglones. Si alguno es largo, la letra se encoge y no toca los bordes. */
function tarjeta(
  { id, x, z, luz }: Pieza,
  renglones: readonly string[],
  mas: Mas = {},
  ancho = MESA - 0.7,
): Solido {
  // Una letra de código ocupa 0,43 veces su cuerpo.
  const largo = 0.43 * Math.max(...renglones.map((texto) => texto.length));
  const cuerpo = Math.min(CUERPO, (ancho - 0.7) / largo);
  return caja(`${id}/tarjeta`, id, [x, SUELO, z], [ancho, 0.35, renglones.length > 1 ? 2.7 : 1.7], 'papel', {
    ...SUBE,
    luz,
    impresos: renglones.map((texto, i) => letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * 1.25])),
    ...mas,
  });
}

/** Un fondo algo más oscuro, para que se vea hasta dónde llega lo que hay encima. */
const fondo = ({ id, x, z }: Pieza, que: Que): Solido =>
  caja(`${id}/fondo`, id, [x, SUELO, z], [MESA - 0.5, 0.05, FILA[que].fondo - 0.2], 'carton', { tono: 0.3 });

/* — Una regla y muchos casos: el tablero de los bordes ——————————————————————————————— */

const PASO = 0.62;
function tablero(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  const medio = (BORDES.length - 1) / 2;
  /** `a` va de izquierda a derecha, y `b`, de delante atrás. */
  const casilla = (a: number, b: number): readonly [number, number] => [
    x + 1.2 + (a - medio) * PASO,
    z - (b - medio) * PASO,
  ];
  const [malaA, malaB] = [BORDES.indexOf('MENOR'), BORDES.indexOf('-1')];
  const [malaX, malaZ] = casilla(malaA, malaB);
  const [primeraX, primeraZ] = casilla(0, BORDES.length - 1);
  return [
    fondo(pieza, 'busca'),
    // La lista, que sirve para los dos números.
    ...BORDES.map((borde, i) =>
      caja(
        `${id}/borde-${String(i)}`,
        id,
        [x - 2.95, SUELO + 0.05, casilla(0, i)[1]],
        [2.4, 0.2, PASO - 0.06],
        'papel',
        {
          ...SUBE,
          luz: i === malaB ? luz : 0,
          impresos: [letra(borde, 0.5)],
        },
      ),
    ),
    {
      id: `${id}/parejas`,
      pieza: id,
      forma: 'cilindro',
      en: [primeraX, SUELO + 0.05, primeraZ],
      mide: [0.4, 0.18, 0.4],
      material: 'papel',
      tono: -0.12,
      copias: { cuantas: [9, 1, 9], paso: [PASO, 0, PASO], menos: [malaA, 0, BORDES.length - 1 - malaB] },
      ...SUBE,
    },
    {
      id: `${id}/mala`,
      pieza: id,
      forma: 'cilindro',
      en: [malaX, SUELO + 0.05, malaZ],
      mide: [0.5, 0.9, 0.5],
      material: 'cobre',
      luz: Math.max(luz, 0.35),
      ...SUBE,
    },
  ];
}

/* — Estropearlo a propósito: las copias ————————————————————————————————————————————— */

const LINEAS = 48;
const COPIA = { ancho: 1.12, fondo: 1.3 } as const;
/** Una copia de `cuentas.c` con la línea cambiada marcada en su sitio. */
const copia = (id: string, pieza: string, linea: number, en: V3, mas: Mas = {}): readonly Solido[] => [
  caja(id, pieza, en, [COPIA.ancho, 0.1, COPIA.fondo], 'papel', { ...SUBE, ...mas }),
  caja(
    `${id}/linea`,
    pieza,
    [en[0], en[1] + 0.1, en[2] + (linea / LINEAS - 0.5) * COPIA.fondo],
    [COPIA.ancho - 0.24, 0.07, 0.13],
    'carton',
    { ...SUBE, tono: -0.7 },
  ),
];
const DEJAN_HUECO: readonly number[] = [...NO_CAMBIAN, ...SIN_MIRAR];
function copias(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  return [
    fondo(pieza, 'busca'),
    ...MUTANTES.flatMap((linea, i) => {
      const en: V3 = [x + ((i % 6) - 2.5) * 1.34, SUELO + 0.05, z + (Math.floor(i / 6) - 1.5) * 1.48];
      return DEJAN_HUECO.includes(i)
        ? [
            caja(`${id}/hueco-${String(i)}`, id, en, [COPIA.ancho, 0.02, COPIA.fondo], 'carton', {
              tono: -0.4,
            }),
          ]
        : copia(`${id}/copia-${String(i)}`, id, linea, en, { luz: luz * 0.5 });
    }),
  ];
}
/** Las que siguen vivas, en fila. */
const vivas = ({ id, x, z, luz }: Pieza, cuales: readonly number[]): readonly Solido[] =>
  cuales.flatMap((cual, i) =>
    copia(
      `${id}/viva-${String(cual)}`,
      id,
      MUTANTES[cual] ?? 0,
      [x + (i - (cuales.length - 1) / 2) * 1.42, SUELO + 0.05, z],
      { luz },
    ),
  );

/* — Seguir el código: cada escalón parte del anterior ————————————————————————————————— */

const CORPUS = ['f', 'fn', 'fn('] as const;
function escalones(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  const sitio = (i: number): V3 => [x + (i - 1) * 2.7, SUELO + 0.05, z - 1.5 + i * 1.3];
  const alto = (i: number): number => 0.5 + i * 0.6;
  return [
    fondo(pieza, 'busca'),
    ...CORPUS.map((texto, i) =>
      caja(`${id}/escalon-${String(i)}`, id, sitio(i), [2.5, alto(i), 2.2], 'papel', {
        ...SUBE,
        luz,
        impresos: [letra(texto, CUERPO)],
      }),
    ),
    ...CORPUS.slice(1).flatMap((_, i) => {
      const [de, a] = [sitio(i), sitio(i + 1)];
      return flecha(
        `${id}/sube-${String(i)}`,
        id,
        [de[0] + 0.9, de[1] + alto(i), de[2] - 0.8],
        [a[0] - 0.9, a[1] + alto(i + 1), a[2] - 0.8],
        { arco: 0.5, radio: 0.07 },
        { ...SUBE, luz: 0 },
      );
    }),
  ];
}

/* — Comparar dos que deberían coincidir ————————————————————————————————————————————— */

const POR_FILA = 15;
/** Todos los programas menos los que se han puesto delante, con el hueco de esos. */
function programas(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  const [ancho, hondo] = [0.55, 0.57];
  const filas = PROGRAMAS / POR_FILA;
  const iguales = PROGRAMAS - DISTINTOS;
  const [enteras, sueltos] = [Math.floor(iguales / POR_FILA), iguales % POR_FILA];
  const en = (columna: number, fila: number, y: number): V3 => [
    x + (columna - (POR_FILA - 1) / 2) * ancho,
    y,
    z + (fila - (filas - 1) / 2) * hondo,
  ];
  const tanda = (
    cual: string,
    sitio: V3,
    cuantas: V3,
    alto: number,
    mas: Mas,
    material: 'papel' | 'carton',
  ) =>
    ({
      id: `${id}/${cual}`,
      pieza: id,
      forma: 'caja',
      en: sitio,
      mide: [0.42, alto, 0.42],
      material,
      copias: { cuantas, paso: [ancho, 0, hondo] },
      ...mas,
    }) satisfies Solido;
  const y = SUELO + 0.05;
  return [
    fondo(pieza, 'busca'),
    tanda('enteras', en(0, 0, y), [POR_FILA, 1, enteras], 0.22, { ...SUBE, luz: luz * 0.4 }, 'papel'),
    tanda('sueltos', en(0, enteras, y), [sueltos, 1, 1], 0.22, { ...SUBE, luz: luz * 0.4 }, 'papel'),
    tanda('huecos', en(sueltos, enteras, y), [DISTINTOS, 1, 1], 0.02, { tono: -0.4 }, 'carton'),
  ];
}
/** Los que no escriben lo mismo, cada uno con sus dos salidas. */
function distintos(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  return [
    fondo(pieza, 've'),
    ...[0, 1].map(
      (salida) =>
        ({
          id: `${id}/salida-${String(salida)}`,
          pieza: id,
          forma: 'caja',
          en: [x - 3.42 + salida * 0.42, SUELO + 0.05, z - 0.65],
          mide: [0.4, salida === 0 ? 0.3 : 0.75, 0.8],
          material: 'papel',
          tono: salida === 0 ? -0.2 : 0,
          copias: { cuantas: [DISTINTOS / 2, 1, 2], paso: [1.07, 0, 1.3] },
          ...SUBE,
          luz,
        }) satisfies Solido,
    ),
  ];
}

/* — Recorrerlos todos: los estados, por lo lejos que quedan ——————————————————————————————— */

const NIVELES = [1, ...VIENEN_DE.map(({ length }) => length)];
function arbol(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  const y = SUELO + 0.05;
  const sitio = (nivel: number, cual: number): V3 => {
    const cuantos = NIVELES[nivel] ?? 1;
    return [x + (cual - (cuantos - 1) / 2) * (cuantos > 6 ? 0.62 : 1.3), y, z - 2.4 + nivel * 1.2];
  };
  const enElCamino = (nivel: number, cual: number): boolean =>
    nivel === 0 || HASTA_EL_MALO[nivel - 1] === cual;
  return [
    fondo(pieza, 'busca'),
    ...NIVELES.flatMap((cuantos, nivel) =>
      Array.from({ length: cuantos }, (_, cual): Solido => {
        const suyo = enElCamino(nivel, cual);
        const malo = suyo && nivel === NIVELES.length - 1;
        return {
          id: `${id}/estado-${String(nivel)}-${String(cual)}`,
          pieza: id,
          forma: 'cilindro',
          en: sitio(nivel, cual),
          mide: [0.46, malo ? 0.7 : 0.25, 0.46],
          material: malo ? 'cobre' : 'papel',
          tono: suyo ? 0 : -0.15,
          luz: suyo ? luz : 0,
          ...SUBE,
        };
      }),
    ),
    ...VIENEN_DE.flatMap((padres, i) =>
      padres.map((padre, cual): Solido => {
        const suyo = enElCamino(i + 1, cual) && enElCamino(i, padre);
        const [de, a] = [sitio(i, padre), sitio(i + 1, cual)];
        return {
          id: `${id}/paso-${String(i)}-${String(cual)}`,
          pieza: id,
          forma: 'hilo',
          en: [de[0], de[1] + 0.12, de[2]],
          hasta: [a[0], a[1] + 0.12, a[2]],
          radio: suyo ? 0.09 : 0.035,
          material: 'cobre',
          luz: suyo ? luz : 0,
          ...SUBE,
        };
      }),
    ),
  ];
}
/** Tres casillas, dos partículas y a quién se sigue. */
function modelo(pieza: Pieza): readonly Solido[] {
  const { id, x, z, luz } = pieza;
  const casilla = (i: number): number => x + (i - 1) * 2.1;
  return [
    fondo(pieza, 'pide'),
    ...[0, 1, 2].map((i) =>
      caja(`${id}/casilla-${String(i)}`, id, [casilla(i), SUELO + 0.05, z], [1.9, 0.12, 1.9], 'carton', {
        tono: -0.35,
        luz: luz * 0.4,
      }),
    ),
    ...[0, 1].map(
      (i) =>
        ({
          id: `${id}/particula-${String(i)}`,
          pieza: id,
          forma: 'cilindro',
          en: [casilla(i), SUELO + 0.17, z],
          mide: [1.4, 0.4, 1.4],
          material: 'papel',
          luz,
          impresos: [letra(String(i), CUERPO)],
          ...SUBE,
        }) satisfies Solido,
    ),
  ];
}

/* — Las mesas ———————————————————————————————————————————————————————————————————— */

/** Lo que lleva cada una en cada fila. */
const LLEVA: Readonly<Record<Manera, Readonly<Record<Que, (pieza: Pieza) => readonly Solido[]>>>> = {
  regla: {
    pide: (pieza) => [tarjeta(pieza, ['a % b', 'en Python'])],
    busca: tablero,
    ve: (pieza) => [tarjeta(pieza, ['MENOR % -1', 'caso 238'])],
    // Las dos se cumplen. La segunda es la de una división que redondea mal.
    calla: (pieza) => [tarjeta(pieza, ['0*2 + -1 == -1', '-1*2 + 1 == -1'])],
  },
  mutante: {
    pide: (pieza) => [tarjeta(pieza, ['14 a mano', '5000 al azar'])],
    busca: copias,
    // Los tres piden lo mismo: una prueba con un -1.
    ve: (pieza) => [
      fondo(pieza, 've'),
      ...vivas({ ...pieza, x: pieza.x - 2.15 }, SIN_MIRAR),
      tarjeta({ ...pieza, x: pieza.x + 2.2 }, ['con -1'], {}, 3.9),
    ],
    calla: (pieza) => [
      fondo(pieza, 'calla'),
      ...vivas({ ...pieza, x: pieza.x - 2.4 }, NO_CAMBIAN),
      tarjeta({ ...pieza, x: pieza.x + 1.8 }, ['b + a'], {}, 4),
    ],
  },
  fuzzer: {
    pide: (pieza) => [tarjeta(pieza, ['unos bytes', 'parametros()'])],
    busca: escalones,
    ve: (pieza) => [tarjeta(pieza, ['fn()', 'lee en -1'])],
    calla: (pieza) => [tarjeta(pieza, ['sin ASan', 'no se queja'])],
  },
  dos: {
    pide: (pieza) => [
      fondo(pieza, 'pide'),
      ...['gcc', 'clang'].map((texto, i) =>
        caja(
          `${pieza.id}/${texto}`,
          pieza.id,
          [pieza.x + (i - 0.5) * 4, SUELO + 0.05, pieza.z + 0.2],
          [3.7, 0.6, 2],
          'papel',
          {
            ...SUBE,
            luz: pieza.luz,
            impresos: [letra(texto, CUERPO)],
          },
        ),
      ),
    ],
    busca: programas,
    ve: distintos,
    calla: (pieza) => [tarjeta(pieza, ['los dos, mal,', 'y coinciden'])],
  },
  todos: {
    pide: modelo,
    busca: arbol,
    ve: (pieza) => [tarjeta(pieza, ['nace, nace,', 'sigo, se quita'])],
    calla: (pieza) => [tarjeta(pieza, ['la 0 es 000', 'la 8 es 000'])],
  },
};
const TITULOS: Readonly<Record<Manera, string>> = {
  regla: 'una regla',
  mutante: 'estropearlo',
  fuzzer: 'un fuzzer',
  dos: 'comparar dos',
  todos: 'todos',
};
const NOMBRES: Readonly<Record<Que, string>> = {
  pide: 'le das',
  busca: 'busca',
  ve: 'encontró',
  calla: 'no ve',
};

/** Un rótulo en la mesa. No es de ninguna pieza, porque la cámara se iría a leerlo. */
const rotulo = (id: string, texto: string, cuerpo: number, en: V3): Solido =>
  caja(id, null, en, [Math.min(anchoDeLetra(texto, cuerpo), MESA - 0.4), 0.02, cuerpo], 'carton', {
    impresos: [letra(texto, cuerpo, [0, 0], { letra: 'interfaz' })],
  });

/** Lo que se ataca: las cinco operaciones y la función que lee la cabecera. */
function cuentas(luz: number): readonly Solido[] {
  const [x, z] = [(xDe('regla') + xDe('fuzzer')) / 2, DETRAS - 2.6];
  const ancho = xDe('fuzzer') - xDe('regla') + MESA;
  return [
    caja('cuentas', 'cuentas', [x, 0, z], [ancho, SUELO, 3], 'carton', { luz: luz * 0.4 }),
    ...['a + b', 'a - b', 'a * b', 'a / b', 'a % b', 'fn(a, b)'].map((texto, i) => {
      const esLaCabecera = i === 5;
      return caja(
        `cuentas/${String(i)}`,
        'cuentas',
        [x - 11.7 + i * 4.25 + (esLaCabecera ? 1.2 : 0), SUELO, z],
        [esLaCabecera ? 6.4 : 4, 0.5, 2.3],
        'papel',
        { ...SUBE, luz, impresos: [letra(texto, 1.45)] },
      );
    }),

    ...(['regla', 'fuzzer'] as const).flatMap((cual) =>
      flecha(
        `ataca-${cual}`,
        cual,
        [xDe(cual) + (cual === 'regla' ? 2.9 : 3.6), SUELO + 0.1, DETRAS + 0.5],
        [xDe(cual) + (cual === 'regla' ? 2.9 : 3.6), SUELO + 0.4, DETRAS - 1.7],
        { arco: 0.6, radio: 0.09 },
        { luz: 0 },
      ),
    ),
  ];
}

const COLUMNA = xDe('regla') - MESA / 2 - 3.9;

function todos({ habla }: Estado): readonly Solido[] {
  const luz = (id: string): number => (habla === id ? 1 : 0);
  return [
    ...cuentas(luz('cuentas')),
    ...(['pide', 'busca', 've', 'calla'] as const).map((que) =>
      rotulo(`fila-${que}`, NOMBRES[que], 1.35, [COLUMNA, 0, FILA[que].z]),
    ),
    ...MANERAS.flatMap((cual) => {
      const x = xDe(cual);
      return [
        caja(`mesa-${cual}`, cual, [x, 0, (DETRAS + DELANTE) / 2], [MESA, SUELO, DELANTE - DETRAS], 'carton'),
        rotulo(`titulo-${cual}`, TITULOS[cual], 1.42, [x, SUELO, DETRAS + 0.95]),
        ...(['pide', 'busca', 've', 'calla'] as const).flatMap((que) => {
          const id = `${cual}/${que}`;
          return LLEVA[cual][que]({ id, x, z: FILA[que].z, luz: luz(id) });
        }),
      ];
    }),
  ];
}
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(todos(REPOSO), { grados: -3, altura: 54 });
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todos(estado) });
