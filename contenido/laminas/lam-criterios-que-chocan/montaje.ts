/**
 * Una columna por criterio. Detrás van los cinco de Hoare, y delante, los que echaron en falta otros. Los que chocan
 * están unidos por una barra, así que cuando un lenguaje sube uno se ve cuál baja al otro lado. La altura solo dice si
 * se eligió o se perdió. Cuánto pesa cada uno no se puede dibujar.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

interface Columna {
  readonly id: string;
  readonly dice: readonly string[];
}
/** En este orden no se cruza ninguna barra, y los que se ayudan quedan al lado. */
const HOARE = [
  { id: 'hoare/sencillez', dice: ['sencillez'] },
  { id: 'hoare/traduccion', dice: ['traducción', 'rápida'] },
  { id: 'hoare/seguridad', dice: ['seguridad'] },
  { id: 'hoare/codigo', dice: ['código', 'eficiente'] },
  { id: 'hoare/legibilidad', dice: ['legibilidad'] },
] as const satisfies readonly Columna[];
const DESPUES = [
  { id: 'despues/ortogonalidad', dice: ['ortogonalidad'] },
  { id: 'despues/por-dentro', dice: ['sencillez', 'por dentro'] },
  { id: 'despues/crecer', dice: ['que pueda', 'crecer'] },
  { id: 'despues/salida', dice: ['que tenga', 'una salida'] },
  { id: 'despues/comodidad', dice: ['comodidad'] },
] as const satisfies readonly Columna[];
type Criterio = (typeof HOARE)[number]['id'] | (typeof DESPUES)[number]['id'];

export interface Estado {
  /** La columna de la que se habla, y la barra que cuenta lo que se pierde. */
  readonly mira: readonly string[];
  readonly sube?: readonly Criterio[];
  readonly baja?: readonly Criterio[];
  readonly ayudas?: readonly Ayuda[];
}
export const REPOSO: Estado = { mira: [] };

type Ayuda = 'sencillez-traduccion' | 'traduccion-seguridad' | 'codigo-seguridad';
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'lo-que-eligio-c': [
    { mira: ['hoare/codigo'], sube: ['hoare/codigo'] },
    {
      mira: ['hoare/seguridad', 'seguridad-codigo'],
      sube: ['hoare/codigo'],
      baja: ['hoare/seguridad'],
    },
    {
      mira: ['despues/salida', 'seguridad-salida'],
      sube: ['hoare/codigo', 'despues/salida'],
      baja: ['hoare/seguridad'],
    },
    {
      mira: ['despues/comodidad', 'legibilidad-comodidad'],
      sube: ['hoare/codigo', 'despues/salida', 'despues/comodidad'],
      baja: ['hoare/seguridad', 'hoare/legibilidad'],
    },
    {
      mira: ['despues/por-dentro'],
      sube: ['hoare/codigo', 'despues/salida', 'despues/comodidad', 'despues/por-dentro'],
      baja: ['hoare/seguridad', 'hoare/legibilidad'],
    },
  ],
  'lo-que-eligio-pascal': [
    { mira: ['hoare/seguridad'], sube: ['hoare/seguridad'] },
    {
      mira: ['despues/crecer', 'seguridad-crecer'],
      sube: ['hoare/seguridad'],
      baja: ['despues/crecer'],
    },
    {
      mira: ['despues/salida', 'seguridad-salida'],
      sube: ['hoare/seguridad'],
      baja: ['despues/crecer', 'despues/salida'],
    },
  ],
  'la-familia-de-hoare': [
    { mira: ['hoare/sencillez'], sube: ['hoare/sencillez'] },
    {
      mira: ['hoare/traduccion'],
      sube: ['hoare/sencillez', 'hoare/traduccion'],
      ayudas: ['sencillez-traduccion'],
    },
    {
      mira: ['hoare/seguridad'],
      sube: ['hoare/sencillez', 'hoare/traduccion', 'hoare/seguridad'],
      ayudas: ['sencillez-traduccion', 'traduccion-seguridad'],
    },
    {
      mira: ['hoare/codigo'],
      sube: ['hoare/sencillez', 'hoare/traduccion', 'hoare/seguridad', 'hoare/codigo'],
      ayudas: ['sencillez-traduccion', 'traduccion-seguridad', 'codigo-seguridad'],
    },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.5;

/* — Las columnas —————————————————————————————————————————————————————————————————— */

const ANCHO = 9.4;
const FONDO = 4;
const PASO = ANCHO + 2.6;
const DETRAS = -4.9;
const DELANTE = 5.3;
const ALTO = { sube: 3.4, igual: 1.7, baja: 0.35 } as const;

const EQUIS = enFila(HOARE.length, PASO).map(([x]) => x);
const enSuFila = (
  fila: readonly Columna[],
  z: number,
): readonly (readonly [string, readonly [number, number]])[] =>
  fila.map(({ id }, i) => [id, [EQUIS[i] ?? 0, z]]);
const SITIO = new Map([...enSuFila(HOARE, DETRAS), ...enSuFila(DESPUES, DELANTE)]);
const sitioDe = (cual: Criterio): readonly [x: number, z: number] => SITIO.get(cual) ?? [0, 0];

const altoDe = (cual: Criterio, { sube = [], baja = [] }: Estado): number => {
  if (sube.includes(cual)) return ALTO.sube;
  return baja.includes(cual) ? ALTO.baja : ALTO.igual;
};

/** Las barras se apartan con las columnas en las que se apoyan. */
const JUNTAS: Mas = { aparte: [0, 1.4, 0], turno: 0.2 };

const columnas = (estado: Estado): readonly Solido[] =>
  [...HOARE, ...DESPUES].map(({ id, dice }) => {
    const [x, z] = sitioDe(id);
    return caja(id, id, [x, SUELO, z], [ANCHO, altoDe(id, estado), FONDO], 'papel', {
      ...JUNTAS,
      luz: estado.mira.includes(id) ? 1 : 0,
      impresos: dice.map((texto, i) => letra(texto, CUERPO, [0, (i - (dice.length - 1) / 2) * 1.8])),
    });
  });

/* — Las dos mesas ————————————————————————————————————————————————————————————————— */

const LARGO = PASO * (HOARE.length - 1) + ANCHO + 1;
const ROTULO = 2;
const deAncho = (rotulo: string): number => rotulo.length * CUERPO * 0.45 + 1;
const mesa = (
  id: string,
  rotulo: string,
  z: number,
  [rotuloX, rotuloZ]: readonly [number, number],
): readonly Solido[] => {
  const desde = Math.min(z - FONDO / 2, rotuloZ - ROTULO / 2) - 0.5;
  const hasta = Math.max(z + FONDO / 2, rotuloZ + ROTULO / 2) + 0.5;
  return [
    caja(`mesa-${id}`, id, [0, 0, (desde + hasta) / 2], [LARGO, SUELO, hasta - desde], 'carton'),
    caja(`rotulo-${id}`, id, [rotuloX, SUELO, rotuloZ], [deAncho(rotulo), 0.1, ROTULO], 'carton', {
      tono: CLARO,
      impresos: [letra(rotulo, CUERPO)],
    }),
  ];
};
const DE_HOARE = 'los cinco de Hoare';
const mesas: readonly Solido[] = [
  // A la derecha, que por ahí no sube ninguna columna que lo tape.
  ...mesa('hoare', DE_HOARE, DETRAS, [
    LARGO / 2 - 0.5 - deAncho(DE_HOARE) / 2,
    DETRAS - FONDO / 2 - 1.6 - ROTULO / 2,
  ]),
  ...mesa('despues', 'los que pidieron otros', DELANTE, [0, DELANTE + FONDO / 2 + 0.4 + ROTULO / 2]),
];

/* — Las barras y las flechas —————————————————————————————————————————————————————— */

interface Choque {
  readonly id: string;
  readonly entre: readonly [Criterio, Criterio];
  /** Dónde se apoya en cada una, desde el centro de la columna. */
  readonly dx: readonly [number, number];
  readonly por?: 'detras' | 'lado';
}
const CHOQUES: readonly Choque[] = [
  { id: 'sencillez-ortogonalidad', entre: ['hoare/sencillez', 'despues/ortogonalidad'], dx: [-2.4, -2.4] },
  { id: 'sencillez-por-dentro', entre: ['hoare/sencillez', 'despues/por-dentro'], dx: [0.4, 0] },
  { id: 'sencillez-crecer', entre: ['hoare/sencillez', 'despues/crecer'], dx: [3.2, -2.8] },
  { id: 'seguridad-crecer', entre: ['hoare/seguridad', 'despues/crecer'], dx: [-2.4, 0.4] },
  { id: 'seguridad-salida', entre: ['hoare/seguridad', 'despues/salida'], dx: [0.4, 0] },
  { id: 'seguridad-comodidad', entre: ['hoare/seguridad', 'despues/comodidad'], dx: [3.2, -2.8] },
  { id: 'legibilidad-comodidad', entre: ['hoare/legibilidad', 'despues/comodidad'], dx: [1, 1] },
  {
    id: 'seguridad-codigo',
    entre: ['hoare/seguridad', 'hoare/codigo'],
    dx: [ANCHO / 2, -ANCHO / 2],
    por: 'lado',
  },
  { id: 'traduccion-codigo', entre: ['hoare/traduccion', 'hoare/codigo'], dx: [2.4, -2.4], por: 'detras' },
];

function barras(estado: Estado): readonly Solido[] {
  return CHOQUES.flatMap(({ id, entre: [una, otra], dx, por }) => {
    const punta = (cual: Criterio, corre: number, haciaDelante: boolean): V3 => {
      const [x, z] = sitioDe(cual);
      const borde = haciaDelante ? FONDO / 2 : -FONDO / 2;
      return [x + corre, SUELO + altoDe(cual, estado) - 0.18, por === 'lado' ? z + 0.9 : z + borde];
    };
    const de = punta(una, dx[0], por !== 'detras');
    const a = punta(otra, dx[1], false);
    const comun = { material: 'cobre', luz: estado.mira.includes(id) ? 1 : 0, ...JUNTAS } as const;
    return [
      // La de la traducción y el código pasa por encima de la seguridad, que está en medio.
      { ...comun, id, forma: 'hilo', en: de, hasta: a, radio: 0.13, arco: por === 'detras' ? 2.6 : 0 },
      ...[de, a].map(([x, y, z], i): Solido => ({
        ...comun,
        id: `${id}/${String(i)}`,
        forma: 'esfera',
        en: [x, y - 0.27, z],
        mide: [0.54, 0.54, 0.54],
      })),
    ];
  });
}

/** Quién ayuda a quién. Solo se tienden al contarlo, y salen de la columna que ayuda. */
const AYUDAS: readonly (readonly [Ayuda, de: Criterio, a: Criterio])[] = [
  ['sencillez-traduccion', 'hoare/sencillez', 'hoare/traduccion'],
  ['traduccion-seguridad', 'hoare/traduccion', 'hoare/seguridad'],
  ['codigo-seguridad', 'hoare/codigo', 'hoare/seguridad'],
];
const flechas = (estado: Estado): readonly Solido[] =>
  AYUDAS.flatMap(([id, de, a]) => {
    if (estado.ayudas?.includes(id) !== true) return [];
    const [deX, z] = sitioDe(de);
    const [aX] = sitioDe(a);
    const hacia = Math.sign(aX - deX);
    const enElBorde = ANCHO / 2 - 0.5;
    return flecha(
      `ayuda-${id}`,
      null,
      [deX + hacia * enElBorde, SUELO + altoDe(de, estado), z - 1.3],
      [aX - hacia * enElBorde, SUELO + altoDe(a, estado) + 0.1, z - 1.3],
      { arco: 1, radio: 0.13 },
      { luz: 1, ...JUNTAS },
    );
  });

const solidos = (estado: Estado): readonly Solido[] => [
  ...mesas,
  ...columnas(estado),
  ...barras(estado),
  ...flechas(estado),
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 54 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
