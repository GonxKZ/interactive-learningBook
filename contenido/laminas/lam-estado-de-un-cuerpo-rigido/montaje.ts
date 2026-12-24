/**
 * Los 29 números de un cuerpo rígido y lo que significa cada grupo. Detrás está la caja, cayendo sobre una esquina:
 * su sitio, medido desde el rincón del suelo; sus tres ejes; la flecha de su velocidad, y el eje alrededor del que gira.
 * Cada cosa es del mismo material que los números que la guardan. Las aristas sueltas son la caja al acabar el paso, y
 * se calculan con la velocidad que tenga: la flecha acaba siempre en su centro.
 */
import { cruz, cuaternion, encadenar, girar, por, suma, unidad } from '#dominio/montaje/algebra.ts';
import type { Cuaternion } from '#dominio/montaje/algebra.ts';
import { anchoDeLetra } from '#dominio/montaje/camara.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Grupo =
  | 'posicion'
  | 'giro'
  | 'velocidad'
  | 'velocidad-de-giro'
  | 'masa-inversa'
  | 'inercia-propia'
  | 'inercia-del-mundo'
  | 'fuerza-y-par';

export interface Estado {
  /** La velocidad antes del paso, con la gravedad ya sumada, o después de los golpes. */
  readonly velocidad: 'de-antes' | 'con-peso' | 'tras-el-golpe';
  /** La inercia vista desde el mundo ya está calculada. */
  readonly inercia: boolean;
  readonly movida: boolean;
  readonly girada: boolean;
  /** Los números que se leen o se escriben en este paso. */
  readonly mira: readonly Grupo[];
}

export const REPOSO: Estado = {
  velocidad: 'tras-el-golpe',
  inercia: true,
  movida: false,
  girada: false,
  mira: [],
};
const ANTES: Estado = { ...REPOSO, velocidad: 'de-antes', inercia: false };
export const estadoDelPaso = pasosDe<Estado>({
  'un-paso': [
    { ...ANTES, mira: ['giro'] },
    { ...ANTES, inercia: true, mira: ['inercia-del-mundo'] },
    { ...REPOSO, velocidad: 'con-peso', mira: ['fuerza-y-par', 'velocidad', 'velocidad-de-giro'] },
    { ...REPOSO, mira: ['velocidad', 'velocidad-de-giro'] },
    { ...REPOSO, mira: ['velocidad', 'velocidad-de-giro', 'masa-inversa', 'inercia-del-mundo'] },
    { ...REPOSO, movida: true, mira: ['posicion'] },
    { ...REPOSO, movida: true, girada: true, mira: ['giro'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/* — La caja ————————————————————————————————————————————————————————————————— */

const LADOS: V3 = [4, 2.5, 3];
/** Los listones sobresalen la mitad de lo que miden. */
const LISTON = 0.34;
const AL_EMPEZAR = cuaternion([14, -30, 20]);
/** Alrededor de qué gira, y cuántos grados en un paso. */
const EJE = unidad([-0.35, 0.3, -1]);
const GRADOS = 38;
const vuelta = ((GRADOS / 2) * Math.PI) / 180;
const UN_PASO: Cuaternion = [...por(EJE, Math.sin(vuelta)), Math.cos(vuelta)];

/** Lo que avanza en un paso con cada velocidad. */
const AVANZA: Readonly<Record<Estado['velocidad'], V3>> = {
  'de-antes': [5.4, -0.4, 0.2],
  'con-peso': [5.4, -1.5, 0.2],
  'tras-el-golpe': [5, 0.05, 0.2],
};

const RINCON: V3 = [-13, 0, -5.4];
const esquinas = [-1, 1].flatMap((x) =>
  [-1, 1].flatMap((y) =>
    [-1, 1].map((z): V3 => [
      (x * (LADOS[0] + LISTON)) / 2,
      (y * (LADOS[1] + LISTON)) / 2,
      (z * (LADOS[2] + LISTON)) / 2,
    ]),
  ),
);
/** Empieza apoyada en su esquina más baja. */
const APOYADA = -Math.min(...esquinas.map((una) => girar(una, AL_EMPEZAR)[1]));
const EN: V3 = [-3.6, APOYADA, -7.6];
const LA_QUE_TOCA = esquinas
  .map((una) => suma(EN, girar(una, AL_EMPEZAR)))
  .reduce((baja, una) => (una[1] < baja[1] ? una : baja));

/** Los grados de un giro, en el orden en que los pide un sólido. */
function enGrados(giro: Cuaternion): V3 {
  const [x, y, z] = [girar([1, 0, 0], giro), girar([0, 1, 0], giro), girar([0, 0, 1], giro)];
  const grados = 180 / Math.PI;
  return [Math.atan2(y[2], z[2]) * grados, Math.asin(-x[2]) * grados, Math.atan2(x[1], x[0]) * grados];
}

interface Puesta {
  readonly centro: V3;
  readonly giro: Cuaternion;
}

/** Un trozo que va con la caja: `en` y `mide`, en los ejes de ella y desde su centro. */
function suyo(
  { centro, giro }: Puesta,
  id: string,
  pieza: string,
  en: V3,
  mide: V3,
  material: Material,
  mas: Mas = {},
): Solido {
  return caja(id, pieza, suma(centro, girar(en, giro)), mide, material, { giro: enGrados(giro), ...mas });
}

/** Un cajón de madera: el cuerpo y un listón en cada arista. */
function cajon(puesta: Puesta): readonly Solido[] {
  const [ancho, alto, fondo] = LADOS;
  const id = (que: string): string => `caja/${que}`;
  const listones = [-1, 1].flatMap((a) =>
    [-1, 1].flatMap((b): readonly (readonly [string, V3, V3])[] => {
      const cual = `${String(a)}${String(b)}`;
      return [
        [`x${cual}`, [0, (a * alto) / 2 - LISTON / 2, (b * fondo) / 2], [ancho + LISTON, LISTON, LISTON]],
        [`y${cual}`, [(a * ancho) / 2, -alto / 2, (b * fondo) / 2], [LISTON, alto, LISTON]],
        [`z${cual}`, [(a * ancho) / 2, (b * alto) / 2 - LISTON / 2, 0], [LISTON, LISTON, fondo + LISTON]],
      ];
    }),
  );
  return [
    suyo(puesta, id('cuerpo'), 'cuerpo', [0, -alto / 2, 0], [ancho, alto, fondo], 'electrodo', {
      tono: -0.1,
    }),
    ...listones.map(([cual, en, mide]) =>
      suyo(puesta, id(cual), 'cuerpo', en, mide, 'carton', { tono: -0.3 }),
    ),
  ];
}

/** Las aristas de la caja en el sitio al que va. */
function aristas({ centro, giro }: Puesta): readonly Solido[] {
  const en = esquinas.map((una) => suma(centro, girar(una, giro)));
  return en.flatMap((desde, i) =>
    en.flatMap((hasta, j): readonly Solido[] => {
      const [a, b] = [esquinas[i] ?? [0, 0, 0], esquinas[j] ?? [0, 0, 0]];
      const distintas = a.filter((uno, eje) => uno !== b[eje]).length;
      return i < j && distintas === 1
        ? [
            {
              id: `despues/${String(i)}-${String(j)}`,
              pieza: 'cuerpo',
              forma: 'hilo',
              en: desde,
              hasta,
              radio: 0.045,
              material: 'aluminio',
            },
          ]
        : [];
    }),
  );
}

const recto = (id: string, pieza: string, en: V3, hasta: V3, material: Material, radio = 0.09): Solido => ({
  id,
  pieza,
  forma: 'hilo',
  en,
  hasta,
  radio,
  material,
});

/** Desde el rincón de delante: cuánto a la derecha, cuánto hacia el fondo y cuánto hacia arriba. */
function donde({ centro: [x, y, z] }: Puesta): readonly Solido[] {
  const [ox, , oz] = RINCON;
  const pegado = 0.1;
  return [
    recto('sitio/x', 'posicion', [ox, pegado, oz], [x, pegado, oz], 'cobre'),
    recto('sitio/z', 'posicion', [x, pegado, oz], [x, pegado, z], 'cobre'),
    recto('sitio/y', 'posicion', [x, pegado, z], [x, y + 1.3, z], 'cobre'),
    recto('sitio/rincon', 'posicion', [ox, 0, oz], [ox, 0.6, oz], 'cobre', 0.26),
  ];
}

/** Hacia dónde mira: los tres ejes de la caja, que salen de sus caras. */
const SALEN = 1.1;
const PUNTAS: readonly V3[] = [
  [LADOS[0] / 2 + SALEN, 0, 0],
  [0, LADOS[1] / 2 + SALEN, 0],
  [0, 0, LADOS[2] / 2 + SALEN],
];
const ejes = ({ centro, giro }: Puesta): readonly Solido[] =>
  PUNTAS.map((punta, cual) =>
    recto(`ejes/${String(cual)}`, 'giro', centro, suma(centro, girar(punta, giro)), 'oro', 0.17),
  );

/** El eje alrededor del que gira, con un aro que lo rodea. */
function eje({ centro }: Puesta): readonly Solido[] {
  const punta = suma(centro, por(EJE, -3.4));
  const cola = suma(centro, por(EJE, 3.1));
  const aro = suma(centro, por(EJE, -2.55));
  const uno = unidad([EJE[2], 0, -EJE[0]]);
  const otro = cruz(EJE, uno);
  const LADOS_DEL_ARO = 14;
  const enAro = (i: number): V3 => {
    const angulo = (i / LADOS_DEL_ARO) * 2 * Math.PI;
    return suma(aro, suma(por(uno, Math.cos(angulo) * 1.15), por(otro, Math.sin(angulo) * 1.15)));
  };
  return [
    ...flecha(
      'eje',
      'velocidad-de-giro',
      cola,
      punta,
      { radio: 0.1, arco: 0, material: 'silicio' },
      { luz: 0, tono: 0.3 },
    ),
    // Le falta un trozo, y así se ve hacia dónde da la vuelta.
    ...Array.from({ length: LADOS_DEL_ARO - 3 }, (_, i) => ({
      ...recto(`eje/aro-${String(i)}`, 'velocidad-de-giro', enAro(i), enAro(i + 1), 'silicio', 0.075),
      tono: 0.3,
    })),
  ];
}

/* — Los números ————————————————————————————————————————————————————————————— */

const LADO = 1.72;
const PASO = LADO + 0.1;
const ENTRE_GRUPOS = 0.6;
const ALTO = 0.8;
const PISO = 0.35;

interface DeGrupo {
  readonly id: Grupo;
  readonly nombres: readonly (readonly [renglones: readonly string[], letras: readonly string[]])[];
  readonly material: Material;
  readonly tono?: number;
}
const ESTADO: readonly DeGrupo[] = [
  { id: 'posicion', nombres: [[['posición'], ['x', 'y', 'z']]], material: 'cobre' },
  { id: 'giro', nombres: [[['giro'], ['w', 'x', 'y', 'z']]], material: 'oro' },
  { id: 'velocidad', nombres: [[['velocidad'], ['x', 'y', 'z']]], material: 'laca', tono: 0.35 },
  {
    id: 'velocidad-de-giro',
    nombres: [
      [
        ['velocidad', 'de giro'],
        ['x', 'y', 'z'],
      ],
    ],
    material: 'silicio',
    tono: 0.3,
  },
];
const FIJO: readonly DeGrupo[] = [
  { id: 'masa-inversa', nombres: [[['1/masa'], ['w']]], material: 'ceramica' },
  { id: 'inercia-propia', nombres: [[['1/inercia'], ['x', 'y', 'z']]], material: 'ceramica' },
];
const CALCULADO: readonly DeGrupo[] = [
  {
    id: 'inercia-del-mundo',
    nombres: [
      [
        ['1/inercia', 'en el mundo'],
        ['0', '1', '2', '3', '4', '5'],
      ],
    ],
    material: 'tungsteno',
    tono: 0.2,
  },
  {
    id: 'fuerza-y-par',
    nombres: [
      [['fuerza'], ['x', 'y', 'z']],
      [['par'], ['x', 'y', 'z']],
    ],
    material: 'papel',
  },
];

const CUERPO = 1.15;
const anchoDelNombre = (renglones: readonly string[]): number =>
  Math.max(...renglones.map((uno) => anchoDeLetra(uno, CUERPO))) + 0.3;
/** Cada grupo mide lo que piden sus dados o su nombre, lo que sea más ancho. Así ningún nombre pisa al de al lado. */
const anchoDelGrupo = ([renglones, letras]: DeGrupo['nombres'][number]): number =>
  Math.max(letras.length * PASO, anchoDelNombre(renglones));
const anchoDe = (grupos: readonly DeGrupo[]): number =>
  grupos
    .flatMap(({ nombres }) => nombres)
    .reduce((ancho, uno) => ancho + anchoDelGrupo(uno) + ENTRE_GRUPOS, -ENTRE_GRUPOS);

/** Una fila de grupos, desde `x`, con la chapa de su nombre delante. */
function fila(
  grupos: readonly DeGrupo[],
  x: number,
  z: number,
  { mira, inercia }: Estado,
): readonly Solido[] {
  let desde = x;
  return grupos.flatMap(({ id, nombres, material, tono = 0 }) =>
    nombres.flatMap((grupo, cual) => {
      const [renglones, letras] = grupo;
      const centro = desde + anchoDelGrupo(grupo) / 2;
      desde += anchoDelGrupo(grupo) + ENTRE_GRUPOS;
      const fondo = renglones.length * 1.2 * CUERPO + 0.3;
      const nombre = caja(
        `${id}/nombre-${String(cual)}`,
        id,
        [centro, PISO, z + LADO / 2 + 0.15 + fondo / 2],
        [anchoDelNombre(renglones), 0.04, fondo],
        'papel',
        {
          aparte: [0, 1.4, 0],
          impresos: renglones.map((uno, i) =>
            letra(uno, CUERPO, [0, (i - (renglones.length - 1) / 2) * 1.2 * CUERPO]),
          ),
        },
      );
      // La inercia vista desde el mundo está hundida hasta que se calcula.
      const alto = id === 'inercia-del-mundo' && !inercia ? 0.12 : ALTO;
      const dados = letras.map((una, i) =>
        caja(
          `${id}/${String(cual)}-${String(i)}`,
          id,
          [centro + (i - (letras.length - 1) / 2) * PASO, PISO, z],
          [LADO, alto, LADO],
          material,
          { tono, aparte: [0, 1.4, 0], luz: mira.includes(id) ? 0.5 : 0, impresos: [letra(una, 1.25)] },
        ),
      );
      return [nombre, ...dados];
    }),
  );
}

const Z_ESTADO = -2.4;
const Z_ABAJO = 4.1;

function solidosDe(estado: Estado): readonly Solido[] {
  const avanza = AVANZA[estado.velocidad];
  const despues: Puesta = { centro: suma(EN, avanza), giro: encadenar(UN_PASO, AL_EMPEZAR) };
  const ahora: Puesta = {
    centro: estado.movida ? despues.centro : EN,
    giro: estado.girada ? despues.giro : AL_EMPEZAR,
  };
  const { centro } = ahora;
  const conPeso = estado.mira.includes('fuerza-y-par') || estado.mira.length === 0;
  const conGolpe = estado.mira.includes('velocidad') && estado.velocidad === 'tras-el-golpe';

  const arriba = fila(ESTADO, -anchoDe(ESTADO) / 2, Z_ESTADO, estado);
  const anchoDeAbajo = anchoDe(FIJO) + 1.6 + anchoDe(CALCULADO);
  const fijos = fila(FIJO, -anchoDeAbajo / 2, Z_ABAJO, estado);
  const calculados = fila(CALCULADO, -anchoDeAbajo / 2 + anchoDe(FIJO) + 1.6, Z_ABAJO, estado);
  const enBandeja = (id: string, encima: readonly Solido[]): readonly Solido[] => [
    bandeja(`bandeja-${id}`, id, encima, { margen: 0.35, grosor: PISO }, { tono: -0.1 }),
    ...encima,
  ];
  return [
    caja('mesa', null, [0.2, -0.3, -8.6], [28, 0.3, 7.4], 'ceramica', { tono: 0.1 }),
    ...cajon(ahora),
    ...aristas(despues),
    ...donde(ahora),
    ...ejes(ahora),
    ...eje(ahora),
    ...flecha(
      'v',
      'velocidad',
      centro,
      suma(centro, avanza),
      { radio: 0.15, arco: 0, material: 'laca' },
      {
        luz: estado.mira.includes('velocidad') ? 0.4 : 0,
        tono: 0.35,
      },
    ),
    ...flecha(
      'peso',
      'fuerza-y-par',
      suma(centro, [0, 5, 0]),
      suma(centro, [0, 2.7, 0]),
      { radio: 0.15, arco: 0, material: 'papel', tendida: conPeso },
      { luz: conPeso && estado.mira.length > 0 ? 0.4 : 0 },
    ),
    ...flecha(
      'golpe',
      null,
      LA_QUE_TOCA,
      suma(LA_QUE_TOCA, [0, 1.5, 0.9]),
      { radio: 0.13, arco: 0, tendida: conGolpe, material: 'dato' },
      { luz: conGolpe ? 0.6 : 0 },
    ),
    ...enBandeja('estado', arriba),
    ...enBandeja('lo-fijo', fijos),
    ...enBandeja('lo-calculado', calculados),
  ];
}
const { pose } = conCamara(solidosDe(REPOSO), { grados: -10, altura: 38 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-1, pose, solidos: solidosDe(estado) });
