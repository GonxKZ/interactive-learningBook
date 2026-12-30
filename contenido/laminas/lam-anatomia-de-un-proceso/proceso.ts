/**
 * Un proceso dibujado: su memoria, detrás, y su ficha, delante. Los dos se dibujan con lo mismo, y lo que cambia de uno a
 * otro es el plano. El del 6 ocupa la izquierda, con todas sus tarjetas, y el del 7 la derecha, con las que `fork` le
 * rellena.
 */
import { caja } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Solido, V3 } from '#dominio/montaje/montaje.ts';
import { PROGRAMAS } from './casos.ts';
import type { Parte, Proceso } from './casos.ts';
import {
  cilindro,
  codigo,
  EN_EL_TABLERO,
  EN_LA_TARJETA,
  EN_SU_SITIO,
  ENCIMA,
  ESCALON,
  esfera,
  GRUESO,
  JUNTO,
  ORO,
  papelito,
  paraQueQuepa,
  rotulo,
  siEsta,
  TABLERO,
  vaso,
} from './solidos.ts';
import type { Pieza } from './solidos.ts';

export type Quien = '6' | '7';

/** El centro de algo a lo ancho, y lo que mide. */
type Tramo = readonly [x: number, ancho: number];
type Tarjeta =
  | 'senales'
  | 'estado'
  | 'registros-guardados'
  | 'tablas'
  | 'numero'
  | 'padre'
  | 'dueno'
  | 'carpeta'
  | 'limites';

interface Plano {
  readonly quien: Quien;
  readonly memoria: Tramo;
  readonly instrucciones: Tramo;
  readonly monton: Tramo;
  readonly biblioteca: Tramo;
  readonly pila: Tramo;
  /** De centro a centro de dos letras de la palabra, y lo que mide cada una. */
  readonly letras: readonly [paso: number, lado: number];
  /** Cuánto más pequeña es su letra que la del 6. */
  readonly letra: number;
  readonly tarjetas: Readonly<Partial<Record<Tarjeta, Tramo>>>;
  readonly tabla: Tramo;
}

export const PLANO_DEL_6: Plano = {
  quien: '6',
  memoria: [-4.9, 30.2],
  instrucciones: [-16.4, 6.6],
  monton: [-7.8, 9.2],
  biblioteca: [0.2, 6],
  pila: [6.75, 6.3],
  letras: [1.6, 1.3],
  letra: 1,
  tarjetas: {
    senales: [-16, 7.4],
    estado: [-9.9, 4.2],
    'registros-guardados': [-4.85, 5.3],
    tablas: [0.5, 4.6],
    numero: [-17.85, 3.7],
    padre: [-13.7, 4],
    dueno: [-9.25, 4.3],
    carpeta: [-4.65, 4.3],
    limites: [0.35, 5.1],
  },
  tabla: [7.05, 6.3],
};
export const PLANO_DEL_7: Plano = {
  quien: '7',
  memoria: [30.95, 17],
  instrucciones: [24.95, 4.7],
  monton: [31, 6.6],
  biblioteca: [35.65, 1.9],
  pila: [38.1, 2.4],
  letras: [1.24, 1.1],
  letra: 0.85,
  tarjetas: {
    tablas: [29.15, 3.1],
    'registros-guardados': [33.4, 4.9],
    estado: [37.7, 3],
    numero: [29.35, 3.5],
    padre: [33.15, 3.5],
    carpeta: [37.2, 4],
  },
  tabla: [24.95, 4.7],
};

/* ---- Sitios ---- */

/** El centro y el fondo de lo que hay encima del escalón. */
const DE_LA_MEMORIA = { z: -8.95, fondo: 6.3 } as const;
/** Las dos hileras de tarjetas de la ficha. Entre una y otra cabe un hilo. */
const HILERAS = { detras: { z: 0.65, fondo: 5.6 }, delante: { z: 7.25, fondo: 5.9 } } as const;
const DETRAS: ReadonlySet<Tarjeta> = new Set(['senales', 'estado', 'registros-guardados', 'tablas']);
const hileraDe = (cual: Tarjeta) => (DETRAS.has(cual) ? HILERAS.detras : HILERAS.delante);

/** Un punto encima de una tarjeta, contando desde su centro. */
export const enLaTarjeta = (plano: Plano, cual: Tarjeta, dx = 0, dz = 0): V3 => [
  (plano.tarjetas[cual]?.[0] ?? 0) + dx,
  EN_LA_TARJETA,
  hileraDe(cual).z + dz,
];
export const FILAS_DE_LA_TABLA = [0, 1, 2, 3, 4, 5] as const;
export const zDeLaFila = (fila: number): number => 0.35 + fila * 2.1;
/** Dónde va cada renglón de las instrucciones, contando desde su centro. */
const zDelRenglon = (renglon: number): number => (renglon - 1.5) * 1.5;
export const enElRenglon = (plano: Plano, renglon: number): V3 => [
  plano.instrucciones[0] + plano.instrucciones[1] / 2 - 0.45,
  ESCALON + 0.5,
  DE_LA_MEMORIA.z + zDelRenglon(renglon),
];
/** Los dos huecos de los registros en la ficha. */
export const enSuHueco = (plano: Plano, cual: 0 | 1): V3 => {
  const [x, y, z] = enLaTarjeta(plano, 'registros-guardados', 0, -1.75 + cual * 1.9);
  return [x, y + 0.05, z];
};
/** Cada llamada que está a medias, de la primera a la última. */
export const enLaPila = (plano: Plano, cual: number): V3 => [
  plano.pila[0],
  ESCALON + 0.2 + cual * 0.28,
  -10.85 + cual * 1.4,
];
/** Dónde va cada letra de la palabra mientras está en el búfer. */
export const enElBufer = ({ monton: [x], letras: [paso] }: Plano, letra: number): V3 => [
  x + (letra - 2) * paso,
  ESCALON + 0.65,
  -10.55,
];

const POR_QUIEN: Readonly<Record<Quien, (pieza: string) => string>> = {
  '6': (pieza) => pieza,
  // Del hijo no se separan las partes: todo lo que tiene es una copia de lo que ya está contado.
  '7': () => 'hijo',
};

interface Dibujar {
  readonly plano: Plano;
  readonly de: Proceso;
  /** Lo que todavía no ha nacido espera dentro de lo mismo del padre. Lo que ha terminado se queda en su sitio. */
  readonly donde: (uno: Solido) => V3;
}
/** Un papel del proceso, que se ve si el proceso tiene ya esa parte. */
const suyo =
  ({ plano: { quien }, de, donde }: Dibujar, parte: Parte) =>
  (
    esta: boolean,
    hacer: (id: (nombre: string) => string, pieza: (cual: string) => Pieza) => Solido,
  ): Solido => {
    const uno = hacer((nombre) => `${nombre}-${quien}`, POR_QUIEN[quien]);
    return siEsta(esta && de.tiene[parte], uno, donde(uno));
  };

/* ---- La memoria ---- */

function instrucciones(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const { renglones } = PROGRAMAS[de.programa];
  const [x, ancho] = plano.instrucciones;
  const cuerpo = 1.25 * plano.letra;
  return [
    poner(true, (id, pieza) =>
      caja(
        id('instrucciones'),
        pieza('memoria/instrucciones'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, 0.5, DE_LA_MEMORIA.fondo],
        'papel',
        {
          tono: 0.3,
          aparte: JUNTO,
          turno: 0.4,
          impresos: renglones.map((texto, i) => codigo(texto, cuerpo, [-0.35, zDelRenglon(i)])),
        },
      ),
    ),
    poner(de.renglon !== null, (id, pieza) =>
      caja(
        id('por-donde-va'),
        pieza('memoria/instrucciones'),
        enElRenglon(plano, de.renglon ?? 0),
        [0.5, 0.25, 1.1],
        'cobre',
        { aparte: JUNTO, turno: 0.4 },
      ),
    ),
  ];
}

function monton(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const [x, ancho] = plano.monton;
  const pedido = de.monton === 'pedido';
  const { caben, hay } = de.bufer ?? { caben: 1, hay: 0 };
  const dentro = ancho - 0.6;
  const lleno = Math.max(0.05, ((dentro - 0.5) * hay) / caben);
  return [
    poner(true, (id, pieza) => {
      const suyo = pedido ? ancho : 1.4;
      return vaso(
        id('monton'),
        pieza('memoria/monton'),
        [x - (ancho - suyo) / 2, ESCALON, DE_LA_MEMORIA.z],
        [suyo, 1.2, DE_LA_MEMORIA.fondo],
        'carton',
        { tono: 0.2, aparte: JUNTO, turno: 0.4 },
      );
    }),
    poner(pedido, (id, pieza) =>
      caja(
        id('nombre-del-monton'),
        pieza('memoria/monton'),
        [x, ESCALON + 0.2, -6.8],
        [dentro, 0.12, 1.5],
        'carton',
        { tono: 0.4, aparte: JUNTO, turno: 0.4, impresos: [rotulo('montón', 1.3 * plano.letra, [0, 0])] },
      ),
    ),
    poner(de.bufer !== null, (id, pieza) =>
      vaso(
        id('bufer'),
        pieza('memoria/monton/bufer'),
        [x, ESCALON + 0.2, -10.55],
        [dentro, 0.75, 2.5],
        'resina',
        { aparte: ENCIMA, turno: 0.3 },
      ),
    ),
    // Hasta dónde está lleno.
    poner(de.bufer !== null, (id, pieza) =>
      caja(
        id('lleno'),
        pieza('memoria/monton/bufer'),
        [x - (dentro - 0.5) / 2 + lleno / 2, ESCALON + 0.4, -10.55],
        [lleno, 0.22, 2],
        'dato',
        { luz: 0.7, aparte: ENCIMA, turno: 0.3 },
      ),
    ),
    poner(de.bufer !== null, (id, pieza) =>
      caja(
        id('cuenta-del-bufer'),
        pieza('memoria/monton/bufer'),
        [x, ESCALON + 0.2, -8.45],
        [dentro, 0.25, 1.55],
        'papel',
        {
          tono: 0.35,
          aparte: ENCIMA,
          turno: 0.3,
          impresos: [
            rotulo('búfer', 1.25 * plano.letra, [-dentro / 2 + 1.55 * plano.letra, 0]),
            codigo(
              `${String(hay)} de ${String(caben)}`,
              paraQueQuepa(`${String(hay)} de ${String(caben)}`, dentro - 3.2 * plano.letra, 1.1),
              [1.45 * plano.letra, 0],
            ),
          ],
        },
      ),
    ),
  ];
}

const CUANDO = { 'en-cada-linea': -0.75, 'al-llenarse': 0.6, 'nadie-lo-sabe': -2.2 } as const;
function biblioteca(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const [x, ancho] = plano.biblioteca;
  const grande = plano.quien === '6';
  return [
    poner(true, (id, pieza) =>
      caja(
        id('biblioteca'),
        pieza('memoria/biblioteca'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, 1.5, DE_LA_MEMORIA.fondo],
        'resina',
        {
          tono: 0.1,
          aparte: JUNTO,
          turno: 0.4,
          impresos: grande
            ? [
                rotulo('vacía el búfer', 1, [0.1, -2.2]),
                rotulo('en cada línea', 1, [0.35, -0.75]),
                rotulo('al llenarse', 1, [0.35, 0.6]),
                rotulo('biblioteca', 1.3, [0, 2.35]),
              ]
            : [codigo('libc', 0.95, [0, 0])],
        },
      ),
    ),
    poner(grande && de.vacia !== 'nadie-lo-sabe', (id, pieza) =>
      cilindro(
        id('cuando-se-vacia'),
        pieza('memoria/biblioteca'),
        [x - 2.55, ESCALON + 1.5, DE_LA_MEMORIA.z + CUANDO[de.vacia]],
        [0.7, 0.4, 0.7],
        'cobre',
        { aparte: ENCIMA, turno: 0.3 },
      ),
    ),
  ];
}

/** Las hojas que caben hasta el tope, dibujadas como una torre. */
const HOJAS = 20;
function pila(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const poner = suyo(dibujar, 'memoria');
  const [x, ancho] = plano.pila;
  const [, alturaDeLaTorre, zDeLaTorre] = enLaPila(plano, 3);
  return [
    poner(true, (id, pieza) =>
      caja(
        id('pila'),
        pieza('memoria/pila'),
        [x, ESCALON, DE_LA_MEMORIA.z],
        [ancho, 0.2, DE_LA_MEMORIA.fondo],
        'carton',
        {
          tono: 0.4,
          aparte: JUNTO,
          turno: 0.4,
          impresos: [rotulo('pila', 1.3 * plano.letra, [0, 2.4])],
        },
      ),
    ),
    ...[0, 1, 2].map((cual) => {
      const texto = de.pila[cual] ?? '';
      return poner(texto !== '', (id, pieza) =>
        caja(
          id(`llamada-${String(cual)}`),
          pieza('memoria/pila'),
          enLaPila(plano, cual),
          [ancho - 0.4, 0.22, 2.5],
          'papel',
          {
            tono: 0.3 - cual * 0.15,
            aparte: JUNTO,
            turno: 0.4,
            impresos: [codigo(texto, paraQueQuepa(texto, ancho - 0.8, 1.2), [0, -0.55])],
          },
        ),
      );
    }),
    poner(de.llena, (id, pieza) => ({
      ...caja(
        id('torre'),
        pieza('memoria/pila'),
        [x, alturaDeLaTorre, zDeLaTorre - 1.4],
        [ancho - 0.4, 0.16, 2.5],
        'papel',
        { aparte: JUNTO, turno: 0.4 },
      ),
      copias: { cuantas: [1, HOJAS, 1], paso: [0, 0.3, 0] },
    })),
    poner(de.llena, (id, pieza) =>
      caja(
        id('hasta-donde'),
        pieza('memoria/pila'),
        [x, alturaDeLaTorre + HOJAS * 0.3, zDeLaTorre - 1.4],
        [ancho, 0.3, 2.6],
        'laca',
        { aparte: JUNTO, turno: 0.4, impresos: [codigo('8 MiB', 1.4, [0, 0], 'claro')] },
      ),
    ),
  ];
}

export function memoriaDe(dibujar: Dibujar): readonly Solido[] {
  const { plano, de } = dibujar;
  const [x, ancho] = plano.memoria;
  const nombre = `memoria de ${PROGRAMAS[de.programa].nombre}`;
  // El escalón del 6 se queda aunque su memoria se haya soltado. El del 7 llega y se va con ella.
  const seQueda = plano.quien === '6' || de.tiene.memoria;
  const escalon = caja(
    `escalon-${plano.quien}`,
    POR_QUIEN[plano.quien]('memoria'),
    [x, 0, -8.3],
    [ancho, ESCALON, 8.2],
    'carton',
    {
      tono: -0.1,
      turno: 0,
      impresos: de.tiene.memoria
        ? [rotulo(nombre, 1.25 * (plano.quien === '6' ? 1 : 0.95), [-ancho / 2 + 4.6, 3.3])]
        : [],
    },
  );
  return [
    siEsta(seQueda, escalon, dibujar.donde(escalon)),
    ...instrucciones(dibujar),
    ...monton(dibujar),
    ...biblioteca(dibujar),
    ...pila(dibujar),
  ];
}

/* ---- La ficha ---- */

const NOMBRES: Readonly<Record<Tarjeta, string>> = {
  senales: 'señales',
  estado: 'estado',
  'registros-guardados': 'registros',
  tablas: 'tablas',
  numero: 'número',
  padre: 'padre',
  dueno: 'dueño',
  carpeta: 'carpeta',
  limites: 'topes',
};
/** Con qué parte de la copia llega cada tarjeta. */
const LLEGA_CON: Readonly<Record<Tarjeta, Parte>> = {
  senales: 'tabla',
  estado: 'tabla',
  'registros-guardados': 'registros',
  tablas: 'memoria',
  numero: 'numero',
  padre: 'numero',
  dueno: 'tabla',
  carpeta: 'tabla',
  limites: 'tabla',
};
/** Dónde va el nombre en la cara de cada tarjeta. */
const NOMBRE_EN = 1.95;

/** Una ficha libre: el hueco de cada tarjeta, sin nada dentro. */
function huecosLibres(plano: Plano): readonly Solido[] {
  return (['tablas', 'registros-guardados', 'estado', 'numero', 'padre', 'carpeta'] as const).map((cual) => {
    const [x, ancho] = plano.tarjetas[cual] ?? [0, 1];
    const { z, fondo } = hileraDe(cual);
    return caja(
      `hueco-${cual}`,
      'hijo',
      [x, EN_EL_TABLERO, z],
      [ancho - 0.1, 0.06, fondo - 0.1],
      'electrodo',
      {
        aparte: TABLERO,
        turno: 0.6,
      },
    );
  });
}

function tarjetas(dibujar: Dibujar): readonly Solido[] {
  const { plano } = dibujar;
  return (Object.keys(NOMBRES) as readonly Tarjeta[]).flatMap((cual) => {
    const tramo = plano.tarjetas[cual];
    if (tramo === undefined) return [];
    const { z, fondo } = hileraDe(cual);
    return [
      suyo(dibujar, LLEGA_CON[cual])(true, (id, pieza) =>
        caja(
          id(cual),
          pieza(`ficha/${cual}`),
          [tramo[0], EN_EL_TABLERO, z],
          [tramo[1], GRUESO, fondo],
          'papel',
          {
            tono: 0.1,
            aparte: JUNTO,
            turno: 0.5,
            impresos: [rotulo(NOMBRES[cual], 1.3 * (plano.quien === '6' ? 1 : 0.85), [0, NOMBRE_EN])],
          },
        ),
      ),
    ];
  });
}
