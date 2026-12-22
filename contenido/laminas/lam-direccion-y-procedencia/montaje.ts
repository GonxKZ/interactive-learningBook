/**
 * Dos punteros con la misma dirección, levantados en papel.
 *
 * La memoria es una bandeja con dos cajitas pegadas, cada una con su valla. Un puntero es una tarjeta con dos
 * partes: arriba la dirección, con un hilo que baja al punto al que lleva, y debajo un talón con el nombre de la
 * memoria de la que ha salido, atado a su valla. Un entero es la misma tarjeta sin talón. La lista de memorias
 * expuestas es una hoja en la que se van poniendo sellos.
 *
 * Las tarjetas van de pie detrás de la memoria. Delante tapaban los valores y los sellos. Lo que tiene un hilo
 * atado no se mueve al separar las piezas, y así ningún hilo se queda en el aire.
 *
 * Ejes del motor: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suPaso, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export const PASOS = [
  'memoria',
  'numero-p',
  'numero-q',
  'talon-p',
  'punteros',
  'entero',
  'vuelta',
  'decidido',
] as const;
export type Paso = (typeof PASOS)[number];
export type Memoria = 'x' | 'y';

export interface Estado {
  /**
   * Hasta dónde ha llegado el viaje. Primero se ponen los dos punteros, con el número de cada uno y después su talón.
   * Luego vienen el entero, el puntero que vuelve y lo que se hace con él.
   */
  readonly paso: Paso;
  /** Si `q` también se ha convertido en entero, y por tanto `y` está en la lista. */
  readonly tambienQ: boolean;
  /** Lo que se hace al final con `r`: escribir por él o restarle uno. */
  readonly uso: 'escribe' | 'retrocede';
}

export const REPOSO: Estado = { paso: 'punteros', tambienQ: false, uso: 'escribe' };

const yaEsta = ({ paso }: Estado, cual: Paso): boolean => PASOS.indexOf(paso) >= PASOS.indexOf(cual);

/** Qué memorias están en la lista. */
export function expuestas(estado: Estado): readonly Memoria[] {
  if (!yaEsta(estado, 'entero')) return [];
  return estado.tambienQ ? ['x', 'y'] : ['x'];
}

/** De quién puede ser `r`. Ninguna, si se ha usado para algo que no admite ninguna de las posibles. */
export function deQuienEsR(estado: Estado): readonly Memoria[] {
  if (!yaEsta(estado, 'vuelta')) return [];
  const posibles = expuestas(estado);
  if (estado.paso === 'vuelta') return posibles;
  return posibles.filter((memoria) => memoria === (estado.uso === 'escribe' ? 'y' : 'x'));
}

/** Lo que guarda cada variable. Escribir por `r` solo cambia `y`, y solo si `r` puede ser suyo. */
export function valorDe(memoria: Memoria, estado: Estado): number {
  if (memoria === 'x') return 1;
  const escrita = estado.paso === 'decidido' && estado.uso === 'escribe' && deQuienEsR(estado).includes('y');
  return escrita ? 11 : 2;
}

const conUno = (paso: Paso): Estado => ({ ...REPOSO, paso });
const conLosDos = (paso: Paso): Estado => ({ ...REPOSO, paso, tambienQ: true });

const PASOS_DE = {
  desmontar: [
    conUno('memoria'),
    conUno('memoria'),
    conUno('memoria'),
    conUno('numero-p'),
    conUno('numero-q'),
    conUno('talon-p'),
    conUno('punteros'),
  ],
  'ida-y-vuelta': [
    conUno('punteros'),
    conUno('entero'),
    conUno('entero'),
    conUno('vuelta'),
    conUno('vuelta'),
  ],
  'dos-duenos': [conLosDos('entero'), conLosDos('entero'), conLosDos('vuelta'), conLosDos('decidido')],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;

export const estadoDelPaso = ((recorrido, paso) =>
  suPaso<Estado>(PASOS_DE[suRecorrido(PASOS_DE, recorrido)], paso)) satisfies EstadoDelPaso<Estado>;

const LADO = 6;
const FONDO = -3;
const CENTRO: Readonly<Record<Memoria, number>> = { x: -LADO / 2, y: LADO / 2 };
/** Donde acaba `x` y empieza `y`. */
const LINDE: V3 = [0, 1.3, FONDO];

const rectangulo = (ancho: number, alto: number): readonly (readonly [number, number])[] => [
  [-ancho / 2, -alto / 2],
  [ancho / 2, -alto / 2],
  [ancho / 2, alto / 2],
  [-ancho / 2, alto / 2],
];

const BANDEJA: readonly Solido[] = [
  {
    id: 'bandeja',
    pieza: 'memoria',
    forma: 'caja',
    en: [0, 0, FONDO],
    mide: [2 * LADO + 1.6, 0.3, 5.4],
    material: 'carton',
    impresos: [
      { texto: '0x1000', en: [-LADO + 0.3, 2.2], cuerpo: 0.55, letra: 'codigo' },
      { texto: '0x1008', en: [LADO - 0.3, 2.2], cuerpo: 0.55, letra: 'codigo' },
    ],
    turno: 0,
  },
  {
    id: 'linde',
    pieza: 'linde',
    forma: 'caja',
    en: [0, 0.3, FONDO + 2.2],
    mide: [2.4, 0.08, 0.8],
    material: 'papel',
    impresos: [{ texto: '0x1004', en: [0, 0], cuerpo: 0.55, letra: 'codigo' }],
    turno: 0.2,
  },
];

/** Una cajita con su valla de cuatro tablas. La luz es el valor que guarda. */
function instancia(memoria: Memoria, valor: number): readonly Solido[] {
  const x = CENTRO[memoria];
  const pieza = `instancia-${memoria}`;
  const tono = memoria === 'x' ? 0.25 : -0.25;
  const tabla = (lado: string, en: V3, mide: V3): Solido => ({
    id: `valla-${memoria}-${lado}`,
    pieza,
    forma: 'caja',
    en,
    mide,
    material: 'carton',
    tono,
    turno: 0.1,
  });
  return [
    {
      id: `casilla-${memoria}`,
      pieza,
      forma: 'caja',
      en: [x, 0.3, FONDO],
      mide: [LADO - 0.7, 0.7, 2.4],
      material: 'papel',
      luz: Math.min(valor / 2, 1),
      impresos: [{ texto: `${memoria} = ${String(valor)}`, en: [0, 0], cuerpo: 1, letra: 'codigo' }],
      aparte: [0, 1.8, 0],
      turno: 0.1,
    },
    tabla('izquierda', [x - LADO / 2 + 0.1, 0.3, FONDO], [0.16, 1.2, 3]),
    tabla('derecha', [x + LADO / 2 - 0.1, 0.3, FONDO], [0.16, 1.2, 3]),
    tabla('detras', [x, 0.3, FONDO - 1.5], [LADO - 0.2, 1.2, 0.16]),
    tabla('delante', [x, 0.3, FONDO + 1.5], [LADO - 0.2, 1.2, 0.16]),
  ];
}

interface Tarjeta {
  readonly nombre: string;
  readonly quien: 'p' | 'q' | 'r' | 'entero';
  readonly talones: readonly Memoria[];
}

const ALTO = 6.6;
const DETRAS = -9;
/** El centro de cada tarjeta. La de `r` cae en medio, con un talón a cada lado de su hilo. */
const SITIO: Readonly<Record<Tarjeta['quien'], number>> = { p: -5.9, r: 0, q: 5.9, entero: 11.8 };
/** De qué lado del número sale el hilo de la dirección, para que no cruce ningún letrero. */
const SALIDA: Readonly<Record<Tarjeta['quien'], number>> = { p: 2.3, r: -0.35, q: -2.3, entero: 0 };
const TALON_DE_R: Readonly<Record<Memoria, number>> = { x: -1.5, y: 1.5 };
/** Bajo el número de `p` van sus bytes, y el talón les deja sitio. */
const altoDelTalon = (quien: Tarjeta['quien']): number => ALTO - (quien === 'p' ? 3.8 : 3);

/** Una tarjeta de pie. Los talones cuelgan debajo; si hay dos, `r` todavía puede ser de cualquiera. */
function tarjeta({ nombre, quien, talones }: Tarjeta): readonly Solido[] {
  const x = SITIO[quien];
  const conPartes = quien === 'p' || quien === 'q';
  const pieza = quien === 'entero' ? 'entero' : `puntero-${quien}`;
  const direccion = conPartes ? `direccion-${quien}` : pieza;
  const procedencia = conPartes ? `procedencia-${quien}` : pieza;
  const cuerpo: Solido = {
    id: `tarjeta-${quien}`,
    pieza,
    forma: 'hoja',
    en: [x, ALTO, DETRAS],
    giro: [90, 0, 0],
    hoja: {
      contorno: rectangulo(5, 1.5),
      impresos: [{ texto: nombre, en: [0, 0], cuerpo: 0.6, letra: 'codigo' }],
    },
    material: 'papel',
    aparte: [0, 2.6, 0],
    turno: 0.4,
  };
  const numero: Solido = {
    id: `numero-${quien}`,
    pieza: direccion,
    forma: 'hoja',
    en: [x, ALTO - 1.6, DETRAS + 0.05],
    giro: [90, 0, 0],
    hoja: {
      contorno: rectangulo(5, 1.5),
      impresos: [{ texto: '0x1004', en: [0, 0], cuerpo: 0.9, letra: 'codigo', tinta: 'acento' }],
    },
    material: 'papel',
    tono: 0.3,
    turno: 0.5,
  };
  const alPunto: Solido = {
    id: `hilo-direccion-${quien}`,
    pieza: direccion,
    forma: 'hilo',
    en: [x + SALIDA[quien], ALTO - 2.3, DETRAS + 0.1],
    hasta: LINDE,
    radio: 0.05,
    arco: -0.3,
    material: 'dato',
    luz: 0.6,
    turno: 0.5,
  };
  return [
    cuerpo,
    numero,
    ...(quien === 'entero' ? [] : [alPunto]),
    ...talones.flatMap((memoria): readonly Solido[] => {
      const enX = x + (quien === 'r' ? TALON_DE_R[memoria] : 0);
      const enY = altoDelTalon(quien);
      return [
        {
          id: `talon-${quien}-${memoria}`,
          pieza: procedencia,
          forma: 'hoja',
          en: [enX, enY, DETRAS + 0.1],
          giro: [90, 0, 0],
          hoja: {
            contorno: rectangulo(2.2, 1.2),
            impresos: [{ texto: `de ${memoria}`, en: [0, 0], cuerpo: 0.65 }],
          },
          material: 'carton',
          tono: memoria === 'x' ? 0.25 : -0.25,
          turno: 0.7,
        },
        {
          id: `cuerda-${quien}-${memoria}`,
          pieza: procedencia,
          forma: 'hilo',
          en: [enX, enY - 0.6, DETRAS + 0.1],
          hasta: [CENTRO[memoria], 1.5, FONDO - 1.5],
          radio: 0.08,
          arco: -0.5,
          material: 'papel',
          turno: 0.7,
        },
      ];
    }),
  ];
}

/** Los ocho bytes de la dirección de `p`, con el menos significativo delante. */
const BYTES: readonly Solido[] = [4, 0x10, 0, 0, 0, 0, 0, 0].map((byte, indice) => ({
  id: `byte-p-${String(indice)}`,
  pieza: 'byte-p',
  forma: 'caja',
  en: [SITIO.p + (indice - 3.5) * 0.62, ALTO - 3, DETRAS + 0.12],
  mide: [0.56, 0.5, 0.06],
  material: 'papel',
  luz: byte.toString(2).replaceAll('0', '').length / 8,
  aparte: [(indice - 3.5) * 0.25, -1.2, 2.6],
  turno: 0.9,
}));

function lista(estado: Estado): readonly Solido[] {
  const en: V3 = [10.5, 0.02, FONDO];
  return [
    {
      id: 'lista',
      pieza: 'lista-de-expuestas',
      forma: 'hoja',
      en,
      hoja: {
        contorno: rectangulo(5, 5),
        impresos: [{ texto: 'expuestas', en: [0, -1.9], cuerpo: 0.6 }],
      },
      material: 'papel',
      aparte: [2, 0, 0],
      turno: 0.3,
    },
    ...expuestas(estado).map((memoria, cual): Solido => ({
      id: `sello-${memoria}`,
      pieza: 'lista-de-expuestas',
      forma: 'cilindro',
      en: [en[0] - 1.1 + cual * 2.2, 0.05, FONDO + 0.6],
      mide: [1.7, 0.25, 1.7],
      material: 'carton',
      tono: memoria === 'x' ? 0.25 : -0.25,
      impresos: [{ texto: memoria, en: [0, 0], cuerpo: 0.9, letra: 'codigo' }],
      aparte: [2, 0.5, 0],
      turno: 0.3,
    })),
  ];
}

export function montaje(estado: Estado): Montaje {
  return {
    metros: 0.01,
    pose: { mira: [3, 2.6, -4], distancia: 48, grados: -18, altura: 34 },
    solidos: [
      ...BANDEJA,
      ...instancia('x', valorDe('x', estado)),
      ...instancia('y', valorDe('y', estado)),
      ...(yaEsta(estado, 'numero-p')
        ? [
            ...tarjeta({ nombre: 'p = &x + 1', quien: 'p', talones: yaEsta(estado, 'talon-p') ? ['x'] : [] }),
            ...BYTES,
          ]
        : []),
      ...(yaEsta(estado, 'numero-q')
        ? tarjeta({ nombre: 'q = &y', quien: 'q', talones: yaEsta(estado, 'punteros') ? ['y'] : [] })
        : []),
      ...(yaEsta(estado, 'entero') ? tarjeta({ nombre: 'uintptr_t', quien: 'entero', talones: [] }) : []),
      ...lista(estado),
      ...(yaEsta(estado, 'vuelta') ? tarjeta({ nombre: 'r', quien: 'r', talones: deQuienEsR(estado) }) : []),
    ],
  };
}
