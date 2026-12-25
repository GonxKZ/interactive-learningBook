/**
 * Las lecturas de cuatro hilos sobre una regla de tiempo, y una lámina que las corta en un instante. A la derecha, en la
 * misma fila que cada hilo, lo que el dueño puede saber de él en ese instante con cada manera: un número para todos, un
 * sitio con lo que mira o una bandera. Delante, lo que tarda cada manera en dejar que se borre.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { limitar } from '#dominio/montaje/algebra.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

const QUIENES = ['ana', 'blas', 'carla', 'diego'] as const;
type Quien = (typeof QUIENES)[number];
const MANERAS = ['contar', 'anunciar', 'esperar'] as const;
type Manera = (typeof MANERAS)[number];
type Que = 'lunes' | 'martes' | 'horario';

interface Lectura {
  readonly de: number;
  readonly a: number;
  readonly que: Que;
}
const LECTURAS: Readonly<Record<Quien, readonly Lectura[]>> = {
  ana: [
    { de: 2, a: 8, que: 'lunes' },
    { de: 12, a: 18, que: 'martes' },
  ],
  blas: [
    { de: 0, a: 4, que: 'lunes' },
    { de: 9, a: 15, que: 'martes' },
  ],
  carla: [{ de: 4, a: 17, que: 'horario' }],
  diego: [{ de: 10, a: 16, que: 'martes' }],
};
const RETIRADA = 6;
const HASTA = 18;

/** Lo que está leyendo un hilo en un instante. Al acabar una lectura ya no la tiene. */
const lee = (quien: Quien, t: number): Lectura | undefined =>
  LECTURAS[quien].find(({ de, a }) => de <= t && t < a);
/** El puntero de la cafetería cuenta como uno más, hasta que se retiran. */
const contador = (t: number): number =>
  (t < RETIRADA ? 1 : 0) + QUIENES.filter((quien) => lee(quien, t)?.que === 'lunes').length;
/** La primera vez, desde la retirada, que un hilo no está leyendo nada. */
const reposa = (quien: Quien): number => lee(quien, RETIRADA)?.a ?? RETIRADA;

/** Desde cuándo se pueden borrar los del lunes con cada manera. */
const sinLunes = Math.max(
  RETIRADA,
  ...QUIENES.flatMap((quien) => LECTURAS[quien].filter(({ que }) => que === 'lunes').map(({ a }) => a)),
);
const FINAL: Readonly<Record<Manera, number>> = {
  contar: sinLunes,
  anunciar: sinLunes,
  esperar: Math.max(...QUIENES.map(reposa)),
};

type Encendido = `tiempo/${Quien}` | 'tiempo/retirada' | 'contar/numero' | 'sin-lunes' | 'esperar/final';

export interface Estado {
  /** El instante que se mira. */
  readonly ahora: number;
  /** Las esperas, enteras, o solo lo que se llevaba esperado hasta ese instante. */
  readonly enteras?: boolean;
  readonly enciende?: Encendido | 'anunciar/ana' | 'esperar/ana';
}

export const REPOSO: Estado = { ahora: 7, enteras: true };

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'el-mismo-instante': [
    { ahora: 5, enciende: 'tiempo/ana' },
    { ahora: 6, enciende: 'tiempo/retirada' },
    { ahora: 8, enciende: 'sin-lunes' },
    { ahora: 11, enciende: 'tiempo/diego' },
    { ahora: 17, enciende: 'esperar/final' },
  ],
  'donde-escribe-ana': [
    { ahora: 5, enciende: 'contar/numero' },
    { ahora: 5, enciende: 'anunciar/ana' },
    { ahora: 5, enciende: 'esperar/ana' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const PASO = 1.3;
const enX = (t: number): number => t * PASO - 18.4;
/** Una fila por hilo, y al fondo, lo que ha puesto el dueño. */
const FILA = 2.3;
const enZ = (fila: number): number => -9.4 + fila * FILA;
const Z = {
  dueno: enZ(0),
  hilos: { ana: enZ(1), blas: enZ(2), carla: enZ(3), diego: enZ(4) },
  regla: enZ(5),
  esperas: { contar: enZ(6) + 0.45, anunciar: enZ(7) + 0.3, esperar: enZ(8) + 0.15 },
} as const;
const SUELO = 0.3;
const COLUMNA = {
  contar: { x: 8.5, ancho: 5 },
  anunciar: { x: 14.7, ancho: 6.8 },
  esperar: { x: 21.4, ancho: 6 },
} as const;

const NOMBRES: Readonly<Record<Quien, string>> = { ana: 'Ana', blas: 'Blas', carla: 'Carla', diego: 'Diego' };
/** De qué está hecho cada escrito, en la regla y en los sitios. */
const DE: Readonly<Record<Que, Material>> = { lunes: 'cobre', martes: 'papel', horario: 'estaño' };
const DE_CADA_MANERA: Readonly<Record<Manera, Material>> = {
  contar: 'aluminio',
  anunciar: 'laca',
  esperar: 'oro',
};

/** Un cartel de la medida que se le dé, con su rótulo en el centro. */
const cartel = (
  id: string,
  pieza: string,
  en: V3,
  mide: V3,
  [texto, cuerpo, cual = 'interfaz']: readonly [texto: string, cuerpo: number, cual?: 'interfaz' | 'codigo'],
  mas: Mas = {},
  material: Material = 'papel',
): Solido =>
  caja(id, pieza, en, mide, material, { impresos: [letra(texto, cuerpo, [0, 0], { letra: cual })], ...mas });

const nombre = (quien: string, pieza: string, texto: string, z: number, mas: Mas = {}): Solido =>
  cartel(`nombre-${quien}`, pieza, [enX(0) - 3.7, 0, z], [4.8, SUELO, 2], [texto, 1.5], mas);

/** Dónde va la palabra de un trozo de tiempo, sin que la pisen la raya de la retirada ni la hoja en ningún paso. */
const DONDE_SE_LEE = { antes: 3.6, despues: 13.3 } as const;
/** Los instantes que ocupa media palabra, con su margen. */
const MEDIA_PALABRA = 1.6;

/** Un trozo de tiempo. Si de cuándo acaba depende una de las esperas, lo lleva escrito al final. */
function tramo(
  id: string,
  pieza: string,
  [de, a]: readonly [number, number],
  z: number,
  que: Que,
  { decide = false, ...mas }: Mas & { readonly decide?: boolean },
): Solido {
  const centro = (de + a) / 2;
  const lee =
    que === 'lunes'
      ? Math.min(DONDE_SE_LEE.antes, centro)
      : limitar(DONDE_SE_LEE.despues, de + MEDIA_PALABRA, a - MEDIA_PALABRA);
  return caja(id, pieza, [enX(centro), SUELO, z], [(a - de) * PASO - 0.12, 0.7, 1.9], DE[que], {
    impresos: [
      letra(que, 1.5, [(lee - centro) * PASO, 0], { letra: 'interfaz' }),
      ...(decide ? [letra(String(a), 1.5, [(a - centro) * PASO - 0.25 - 0.47 * String(a).length, 0])] : []),
    ],
    ...mas,
  });
}

/** Los que ha puesto el dueño en la cafetería: los del lunes hasta la retirada, y los del martes después. */
function puestos({ enciende }: Estado): readonly Solido[] {
  const luz = enciende === 'tiempo/retirada' ? 1 : 0;
  const mas: Mas = { aparte: [0, 0.7, 0], turno: 0.4 };
  return [
    nombre('dueno', 'tiempo', 'dueño', Z.dueno),
    tramo('puestos-lunes', 'tiempo', [0, RETIRADA], Z.dueno, 'lunes', mas),
    tramo('puestos-martes', 'tiempo', [RETIRADA, HASTA], Z.dueno, 'martes', mas),
    // La raya de la retirada cruza las cuatro filas, y su número está al pie.
    caja(
      'retirada',
      'tiempo/retirada',
      [enX(RETIRADA), SUELO, (Z.dueno + Z.hilos.diego) / 2],
      [0.24, 1.15, Z.hilos.diego - Z.dueno + 2.2],
      'oro',
      { luz, aparte: [0, 1.7, 0], turno: 0.4 },
    ),
    cartel(
      'instante-de-la-retirada',
      'tiempo/retirada',
      [enX(RETIRADA), SUELO, Z.regla],
      [2.4, 0.2, 1.9],
      [String(RETIRADA), 1.5, 'codigo'],
      { luz },
      'oro',
    ),
  ];
}

const lecturas = ({ enciende }: Estado): readonly Solido[] =>
  QUIENES.flatMap((quien) => {
    const pieza = `tiempo/${quien}`;
    const luz = enciende === pieza ? 1 : 0;
    const z = Z.hilos[quien];
    return [
      nombre(quien, pieza, NOMBRES[quien], z, { luz }),
      ...LECTURAS[quien].map(({ de, a, que }, i) =>
        tramo(`lee-${quien}-${String(i + 1)}`, pieza, [de, a], z, que, {
          luz,
          decide: a === FINAL[que === 'lunes' ? 'contar' : 'esperar'] && de < RETIRADA,
          aparte: [0, 0.7, 0],
          turno: 0.4,
        }),
      ),
    ];
  });

/**
 * La regla y la hoja que corta todas las filas en el instante que se mira. Encima de la regla no hay hoja, para que no tape
 * los números, y el suyo va de pie al fondo.
 */
function regla({ ahora }: Estado): readonly Solido[] {
  const [x0, x1] = [enX(0) - 1.25, enX(HASTA) + 0.6];
  const cortes = [
    ['lecturas', Z.dueno - 1.1, Z.hilos.diego + 1.1],
    ['esperas', Z.esperas.contar - 1.05, Z.esperas.esperar + 1.05],
  ] as const;
  return [
    caja(
      'mesa',
      'tiempo',
      [(x0 + x1) / 2, 0, (Z.dueno + Z.regla) / 2],
      [x1 - x0, SUELO, Z.regla - Z.dueno + 2.3],
      'carton',
    ),
    ...[0, 10, 15].map((n) =>
      cartel(
        `instante-${String(n)}`,
        'tiempo',
        [enX(n), SUELO, Z.regla],
        [2.4, 0.12, 1.9],
        [String(n), 1.5, 'codigo'],
      ),
    ),
    ...cortes.map(([cual, fondo, delante]) =>
      caja(
        `hoja-${cual}`,
        'tiempo/ahora',
        [enX(ahora), SUELO, (fondo + delante) / 2],
        [0.14, 0.95, delante - fondo],
        'vidrio',
        { luz: 0.4, aparte: [0, 1.7, 0], turno: 0.6 },
      ),
    ),
    cartel(
      'instante-que-se-mira',
      'tiempo/ahora',
      [enX(ahora), SUELO + 2.2, Z.dueno - 1.3],
      [3.6, 0.3, 2.5],
      [String(ahora), 2.1, 'codigo'],
      { luz: 0.4, giro: [90, 0, 0], aparte: [0, 1.7, 0], turno: 0.6 },
      'dato',
    ),
  ];
}

/** Lo que mide de fondo la columna de una manera: las cuatro filas de los hilos. */
const CENTRO = (Z.hilos.ana + Z.hilos.diego) / 2;
const LARGO = Z.hilos.diego - Z.hilos.ana + FILA;
const alzada: Mas = { aparte: [0, 0.8, 0], turno: 0 };

const columna = (manera: Manera): readonly Solido[] => {
  const { x, ancho } = COLUMNA[manera];
  return [
    caja(`columna-${manera}`, manera, [x, 0, CENTRO], [ancho, SUELO, LARGO], 'carton'),
    cartel(
      `titulo-${manera}`,
      manera,
      [x, 0, Z.regla],
      [ancho, SUELO, 1.9],
      [manera, 1.5],
      {},
      DE_CADA_MANERA[manera],
    ),
  ];
};

/** Los precios del lunes con su número pegado. Al llegar a cero se borran los dos. */
function contar({ ahora, enciende }: Estado): readonly Solido[] {
  const { x, ancho } = COLUMNA.contar;
  const luz = enciende === 'contar/numero' || (enciende === 'sin-lunes' && ahora === FINAL.contar) ? 1 : 0;
  if (ahora > FINAL.contar) return columna('contar');
  const quedan = contador(ahora);
  return [
    ...columna('contar'),
    ...(quedan > 0
      ? [
          caja('los-del-lunes', 'contar', [x, SUELO, CENTRO - 2.6], [ancho - 0.5, 0.7, 2.6], DE.lunes, {
            impresos: [letra('lunes', 1.5, [0, 0], { letra: 'interfaz' })],
            ...alzada,
          }),
        ]
      : []),
    caja('numero', 'contar/numero', [x, SUELO, CENTRO + 1.4], [ancho - 0.5, 1, 5], 'papel', {
      impresos: [letra(String(quedan), 3.8)],
      luz,
      ...alzada,
    }),
  ];
}

/** Un sitio por hilo, en su fila. Lo que hay escrito es lo que está mirando. */
const anunciar = ({ ahora, enciende }: Estado): readonly Solido[] => {
  const { x, ancho } = COLUMNA.anunciar;
  return [
    ...columna('anunciar'),
    ...QUIENES.flatMap((quien): readonly Solido[] => {
      const pieza = `anunciar/${quien}`;
      const z = Z.hilos[quien];
      const que = lee(quien, ahora)?.que;
      const luz = enciende === pieza ? 1 : 0;
      return [
        caja(`sitio-${quien}`, pieza, [x, SUELO, z], [ancho - 0.3, 0.25, 2.1], 'aluminio', { luz }),
        ...(que === undefined
          ? []
          : [
              caja(`anuncio-${quien}`, pieza, [x, SUELO + 0.25, z], [ancho - 0.6, 0.45, 1.8], DE[que], {
                impresos: [letra(que, 1.5, [0, 0], { letra: 'interfaz' })],
                luz,
                ...alzada,
              }),
            ]),
      ];
    }),
  ];
};

/** Una bandera por hilo, en su fila. Sube una vez y ya no baja. */
const banderas = ({ ahora, enciende }: Estado): readonly Solido[] => {
  const { x } = COLUMNA.esperar;
  return [
    ...columna('esperar'),
    ...QUIENES.flatMap((quien): readonly Solido[] => {
      const pieza = `esperar/${quien}`;
      const z = Z.hilos[quien];
      const arriba = ahora >= reposa(quien);
      const mas: Mas = {
        luz: enciende === pieza || (enciende === 'esperar/final' && quien === 'carla') ? 1 : 0,
        ...alzada,
      };
      return [
        caja(`mastil-${quien}`, pieza, [x - 2.1, SUELO, z + 0.3], [0.22, 2.2, 0.22], 'aluminio', mas),
        caja(
          `bandera-${quien}`,
          pieza,
          arriba ? [x + 0.1, SUELO + 1.5, z + 0.3] : [x + 0.2, SUELO, z + 0.3],
          [4.1, 0.2, 1.4],
          arriba ? 'oro' : 'aluminio',
          { ...mas, giro: arriba ? [90, 0, 0] : [0, 0, 0], tono: arriba ? 0.4 : -0.2 },
        ),
      ];
    }),
  ];
};

/** Lo que tiene que esperar el dueño con cada manera, a la misma escala que las lecturas. */
const esperas = ({ ahora, enteras = false, enciende }: Estado): readonly Solido[] =>
  MANERAS.flatMap((manera): readonly Solido[] => {
    const z = Z.esperas[manera];
    const pieza = `${manera}/final`;
    const final = FINAL[manera];
    const hasta = enteras ? final : Math.min(ahora, final);
    const luz = enciende === pieza || (enciende === 'sin-lunes' && final === sinLunes) ? 1 : 0;
    const mas: Mas = { luz, aparte: [0, 0.5, 0], turno: 0.2 };
    return [
      // Entre el cero y la retirada no hay nada que esperar, y ahí cabe el nombre.
      cartel(
        `nombre-de-la-espera-${manera}`,
        manera,
        [enX(RETIRADA) - 4, 0, z],
        [7.6, SUELO, 1.9],
        [manera, 1.5],
      ),
      ...(hasta > RETIRADA
        ? [
            caja(
              `espera-${manera}`,
              pieza,
              [(enX(RETIRADA) + enX(hasta)) / 2, 0, z],
              [(hasta - RETIRADA) * PASO, 0.6, 1.9],
              DE_CADA_MANERA[manera],
              mas,
            ),
          ]
        : []),
      ...(hasta === final
        ? [
            cartel(
              `borrar-desde-${manera}`,
              pieza,
              [enX(final) + 1.8, 0, z],
              [3, 0.6, 1.9],
              [String(final), 1.6, 'codigo'],
              mas,
            ),
          ]
        : []),
    ];
  });

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...regla(estado),
  ...puestos(estado),
  ...lecturas(estado),
  ...contar(estado),
  ...anunciar(estado),
  ...banderas(estado),
  ...esperas(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = conCamara(solidosDe(REPOSO), { grados: -8, altura: 48 }).pose;

export const montaje = (estado: Estado): Montaje => ({
  metros: 1e-2,
  pose: POSE,
  solidos: solidosDe(estado),
});
