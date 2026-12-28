/**
 * Una carpeta que pasa de mesa en mesa. En cada sitio está dibujado el hueco en el que se deja. Las mesas de atrás son las del
 * lenguaje y las de delante, las de la biblioteca, y los dos carriles se juntan en el pleno, donde se cuentan los votos. De
 * allí se vuelve hacia la izquierda: el borrador, los países que lo votan y los compiladores que lo siguen. Las versiones que
 * la propuesta ha ido dejando atrás se quedan debajo del sitio del que salió.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

/** Dónde se puede dejar la carpeta: el centro de su base. */
const SITIOS = {
  origen: [-20.1, 0.3, -7.8],
  estudio: [-11.1, 0.3, -2.2],
  ewg: [-0.7, 0.7, -8.3],
  lewg: [-0.7, 0.7, -3.4],
  cwg: [10.3, 0.7, -8.3],
  lwg: [10.3, 0.7, -3.4],
  pleno: [20, 0.3, -7.8],
  borrador: [16.8, 2.1, 5.5],
  compiladores: [-13.6, 0.3, 6.5],
} as const satisfies Readonly<Record<string, V3>>;
type Sitio = keyof typeof SITIOS;

export interface Estado {
  /** Sin él es una propuesta cualquiera. */
  readonly numero?: 'P3668' | 'P0847';
  /** La que lleva la carpeta. Se empieza en la 0. */
  readonly version?: number;
  readonly esta: Sitio;
  /** Si ya se ha contado en el pleno. */
  readonly votada: boolean;
  /** En cuántos compiladores está `this auto& self`, que es lo que pedía P0847. */
  readonly programada: 0 | 1 | 2;
  /** El camino por el que ha llegado a donde está. */
  readonly por?: Camino;
  readonly mira?: string;
}

const EMPIEZA = { esta: 'origen', votada: false, programada: 0 } as const;
const VOTADA = { esta: 'borrador', votada: true, programada: 0 } as const;
const P0847 = { ...EMPIEZA, numero: 'P0847' } as const;

export const REPOSO: Estado = { ...EMPIEZA, numero: 'P3668', version: 4, votada: true, programada: 2 };
export const estadoDelPaso = pasosDe<Estado>({
  'por-los-grupos': [
    { ...EMPIEZA, mira: 'papel' },
    { ...EMPIEZA, esta: 'estudio', por: 'a-estudio', mira: 'estudio' },
    { ...EMPIEZA, esta: 'ewg', por: 'sg7', mira: 'diseno/ewg' },
    { ...EMPIEZA, esta: 'cwg', por: 'ewg', mira: 'texto/cwg' },
    { ...EMPIEZA, esta: 'pleno', votada: true, por: 'cwg', mira: 'pleno' },
    { ...VOTADA, por: 'entra', mira: 'borrador' },
    { ...VOTADA, por: 'a-votar', mira: 'paises' },
    { ...VOTADA, por: 'a-programar', mira: 'compilador' },
  ],
  p0847: [
    { ...P0847, version: 0, mira: 'papel/version' },
    { ...P0847, version: 2, esta: 'estudio', por: 'a-estudio', mira: 'estudio' },
    { ...P0847, version: 3, esta: 'ewg', mira: 'diseno/ewg' },
    { ...P0847, version: 5, esta: 'compiladores', por: 'a-probar', mira: 'compilador' },
    { ...P0847, version: 7, esta: 'cwg', por: 'ewg', mira: 'texto/cwg' },
    { ...P0847, version: 7, esta: 'pleno', votada: true, por: 'cwg', mira: 'pleno' },
    { ...P0847, ...VOTADA, version: 7, programada: 1, por: 'a-programar', mira: 'compilador/clang' },
    { ...P0847, ...VOTADA, version: 7, programada: 2, por: 'a-programar', mira: 'compilador/gcc' },
  ],
  biblioteca: [
    { ...EMPIEZA, mira: 'papel' },
    { ...EMPIEZA, esta: 'lewg', por: 'directa', mira: 'diseno/lewg' },
    { ...EMPIEZA, esta: 'lwg', por: 'lewg', mira: 'texto/lwg' },
    { ...EMPIEZA, esta: 'pleno', votada: true, por: 'lwg', mira: 'pleno' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUBE: Mas = { aparte: [0, 1.3, 0], turno: 0.3 };
const luzDe = (mira: string | undefined, pieza: string): number => (mira === pieza ? 1 : 0);

const SUELO = { z: -6.15, fondo: 11.5, alto: 0.3 } as const;
/** El suelo de una zona y su rótulo, que sube con lo que lleva encima y así nada lo tapa. */
const zona = (
  id: string,
  pieza: string,
  {
    x,
    ancho,
    dice,
    luz = 0,
  }: { readonly x: number; readonly ancho: number; readonly dice: string; readonly luz?: number },
): readonly Solido[] => [
  caja(`suelo-${id}`, pieza, [x, 0, SUELO.z], [ancho, SUELO.alto, SUELO.fondo], 'carton', { luz }),
  caja(`rotulo-${id}`, pieza, [x, SUELO.alto, -10.85], [ancho - 0.5, 0.15, 1.7], 'carton', {
    ...SUBE,
    tono: 0.15,
    luz,
    impresos: [letra(dice, 1.25, [0, 0], { letra: 'interfaz' })],
  }),
];

const CARPETA = { ancho: 6.2, fondo: 2 } as const;
/** El hueco de la carpeta en cada sitio. El del borrador va encima de su tapa. */
const huecos = (sitios: readonly (readonly [Sitio, string])[]): readonly Solido[] =>
  sitios.map(([sitio, pieza]) =>
    caja(`hueco-${sitio}`, pieza, SITIOS[sitio], [CARPETA.ancho, 0.04, CARPETA.fondo], 'papel', {
      ...SUBE,
      tono: -0.12,
    }),
  );

function laCarpeta({ numero, version, esta, mira }: Estado): readonly Solido[] {
  const [x, y, z] = SITIOS[esta];
  const encima: Mas = { aparte: [0, 2, 0], turno: 0.3 };
  return [
    caja('carpeta', 'papel', [x, y, z], [CARPETA.ancho, 0.35, CARPETA.fondo], 'laca', {
      ...SUBE,
      luz: luzDe(mira, 'papel'),
    }),
    caja('carpeta-numero', 'papel/numero', [x - 0.95, y + 0.35, z], [3.9, 0.12, 1.7], 'papel', {
      ...encima,
      luz: luzDe(mira, 'papel/numero'),
      impresos: [letra(numero ?? 'P····', 1.2)],
    }),
    caja('carpeta-version', 'papel/version', [x + 2, y + 0.35, z], [1.9, 0.12, 1.7], 'oro', {
      ...encima,
      luz: luzDe(mira, 'papel/version'),
      impresos: [letra(version === undefined ? 'R·' : `R${String(version)}`, 1.2)],
    }),
    // Las de antes, de tres en tres.
    ...Array.from({ length: version ?? 0 }, (_, i) =>
      caja(
        `version-${String(i)}`,
        'papel',
        [-20.1 + ((i % 3) - 1) * 2.05, SUELO.alto, -5.3 + Math.floor(i / 3) * 1.9],
        [1.9, 0.12, 1.7],
        'papel',
        { ...SUBE, tono: -0.1, impresos: [letra(`R${String(i)}`, 1.15)] },
      ),
    ),
  ];
}

const DE_ESTUDIO = [
  { id: 'sg7', nombre: 'SG7', tema: 'reflexión', z: -8.75 },
  { id: 'sg1', nombre: 'SG1', tema: 'hilos', z: -6.65 },
  { id: 'sg16', nombre: 'SG16', tema: 'Unicode', z: -4.55 },
] as const;
const MESAS = [
  { id: 'ewg', grupo: 'diseno', nombre: 'EWG', carril: 'lenguaje', x: -0.7, z: -7.5 },
  { id: 'lewg', grupo: 'diseno', nombre: 'LEWG', carril: 'biblioteca', x: -0.7, z: -2.6 },
  { id: 'cwg', grupo: 'texto', nombre: 'CWG', carril: 'lenguaje', x: 10.3, z: -7.5 },
  { id: 'lwg', grupo: 'texto', nombre: 'LWG', carril: 'biblioteca', x: 10.3, z: -2.6 },
] as const;

function lasMesas({ mira }: Estado): readonly Solido[] {
  return [
    ...zona('papel', 'papel', { x: -20.1, ancho: 6.8, dice: 'propuesta', luz: luzDe(mira, 'papel') * 0.5 }),
    ...zona('estudio', 'estudio', {
      x: -11.1,
      ancho: 8.4,
      dice: 'estudio',
      luz: luzDe(mira, 'estudio') * 0.6,
    }),
    ...DE_ESTUDIO.map(({ id, nombre, tema, z }) =>
      caja(`mesa-${id}`, `estudio/${id}`, [-11.1, SUELO.alto, z], [7.8, 0.4, 1.9], 'papel', {
        ...SUBE,
        luz: luzDe(mira, `estudio/${id}`),
        impresos: [letra(nombre, 1.2, [-2.2, 0]), letra(tema, 1.2, [1.4, 0], { letra: 'interfaz' })],
      }),
    ),
    ...zona('diseno', 'diseno', { x: -0.7, ancho: 9.6, dice: '¿conviene?' }),
    ...zona('texto', 'texto', { x: 10.3, ancho: 9.6, dice: '¿con qué palabras?' }),
    ...MESAS.map(({ id, grupo, nombre, carril, x, z }) =>
      caja(`mesa-${id}`, `${grupo}/${id}`, [x, SUELO.alto, z], [9, 0.4, 4.6], 'papel', {
        ...SUBE,
        luz: luzDe(mira, `${grupo}/${id}`),
        impresos: [
          letra(nombre, 1.25, [-2.7, 1.35]),
          letra(carril, 1.2, [1.35, 1.35], { letra: 'interfaz' }),
        ],
      }),
    ),
    ...huecos([
      ['origen', 'papel'],
      ['estudio', 'estudio'],
      ['ewg', 'diseno/ewg'],
      ['lewg', 'diseno/lewg'],
      ['cwg', 'texto/cwg'],
      ['lwg', 'texto/lwg'],
      ['pleno', 'pleno'],
      ['borrador', 'borrador'],
      ['compiladores', 'compilador'],
    ]),
  ];
}

/** Diez votos. «Consenso» suele ser un 9 a 1. */
const VOTOS = 10;
function elPleno({ votada, mira }: Estado): readonly Solido[] {
  return [
    ...zona('pleno', 'pleno', { x: 20, ancho: 7, dice: 'el pleno', luz: luzDe(mira, 'pleno') * 0.6 }),
    ...Array.from({ length: VOTOS }, (_, i) => {
      const aFavor = i < VOTOS - 1;
      return caja(
        `voto-${String(i)}`,
        'pleno',
        [20 + ((i % 5) - 2) * 1.25, SUELO.alto, -4.2 + Math.floor(i / 5) * 1.9],
        [0.95, votada && aFavor ? 1.3 : 0.15, 0.95],
        votada && aFavor ? 'laca' : 'papel',
        { ...SUBE, luz: votada && aFavor ? luzDe(mira, 'pleno') : 0 },
      );
    }),
  ];
}

const LIBRO = { x: 16.8, z: 4.6 } as const;
const COMPILADORES = [
  { id: 'clang', nombre: 'Clang 18', x: -17.4 },
  { id: 'gcc', nombre: 'GCC 14', x: -9.8 },
] as const;

function laVuelta({ programada, mira }: Estado): readonly Solido[] {
  const luzDelLibro = luzDe(mira, 'borrador');
  return [
    caja('borrador-hojas', 'borrador', [LIBRO.x, 0.2, LIBRO.z], [9.6, 1.5, 5.4], 'papel', {
      ...SUBE,
      luz: luzDelLibro,
    }),
    caja('borrador-tapa-de-abajo', 'borrador', [LIBRO.x, 0, LIBRO.z], [10, 0.2, 5.8], 'electrodo', SUBE),
    caja('borrador-tapa', 'borrador', [LIBRO.x, 1.7, LIBRO.z], [10, 0.4, 5.8], 'electrodo', {
      ...SUBE,
      luz: luzDelLibro,
      impresos: [letra('el borrador', 1.35, [0, -1.6], { letra: 'interfaz' })],
    }),
    caja('suelo-paises', 'paises', [2, 0, 4], [10, SUELO.alto, 5.6], 'carton', {
      ...SUBE,
      luz: luzDe(mira, 'paises') * 0.6,
      impresos: [letra('los países', 1.25, [0, -1.85], { letra: 'interfaz' })],
    }),
    ...Array.from({ length: 12 }, (_, i) =>
      caja(
        `pais-${String(i)}`,
        'paises',
        [2 + ((i % 6) - 2.5) * 1.5, SUELO.alto, 4.3 + Math.floor(i / 6) * 1.6],
        [0.9, 0.7, 0.9],
        'aluminio',
        { ...SUBE, luz: luzDe(mira, 'paises') },
      ),
    ),
    caja('suelo-compiladores', 'compilador', [-13.6, 0, 4.6], [15.6, SUELO.alto, 6.4], 'carton', {
      luz: luzDe(mira, 'compilador') * 0.6,
    }),
    ...COMPILADORES.flatMap(({ id, nombre, x }, i) => {
      const luz = luzDe(mira, `compilador/${id}`);
      const laTiene = programada > i;
      return [
        caja(`compilador-${id}`, `compilador/${id}`, [x, SUELO.alto, 3.4], [7.2, 0.9, 3.5], 'plastico', {
          ...SUBE,
          luz,
        }),
        caja(`nombre-${id}`, `compilador/${id}`, [x, SUELO.alto + 0.9, 2.55], [6.6, 0.1, 1.5], 'papel', {
          ...SUBE,
          luz,
          impresos: [letra(nombre, 1.25)],
        }),
        caja(
          `sabe-${id}`,
          `compilador/${id}`,
          [x, SUELO.alto + 0.9, 4.25],
          [6.6, laTiene ? 0.25 : 0.04, 1.5],
          laTiene ? 'oro' : 'plastico',
          { ...SUBE, luz: laTiene ? luz : 0, impresos: laTiene ? [letra('this auto&', 1.05)] : [] },
        ),
      ];
    }),
  ];
}

/** Siempre están tendidos: son el circuito, y brilla el que se acaba de recorrer. */
const CAMINOS = {
  'a-estudio': { pieza: 'papel', de: [-16.7, 0.3, -7.6], a: [-15.3, 0.3, -7.6] },
  directa: { pieza: 'diseno/lewg', de: [-16.7, 0.3, -1], a: [-5.5, 0.3, -1] },
  sg7: { pieza: 'estudio/sg7', de: [-7.2, 0.6, -9], a: [-5.2, 0.6, -8.2] },
  sg1: { pieza: 'estudio/sg1', de: [-7.2, 0.6, -6.85], a: [-5.2, 0.6, -3.6] },
  sg16: { pieza: 'estudio/sg16', de: [-7.2, 0.6, -4.7], a: [-5.2, 0.6, -2.6] },
  ewg: { pieza: 'diseno/ewg', de: [3.8, 0.6, -7.7], a: [5.8, 0.6, -7.7] },
  lewg: { pieza: 'diseno/lewg', de: [3.8, 0.6, -2.9], a: [5.8, 0.6, -2.9] },
  cwg: { pieza: 'texto/cwg', de: [14.8, 0.6, -7.7], a: [16.5, 0.4, -7.7] },
  lwg: { pieza: 'texto/lwg', de: [14.8, 0.6, -2.9], a: [16.5, 0.4, -2.9] },
  entra: { pieza: 'borrador', de: [20, 0.3, -0.4], a: [20, 2, 1.8] },
  'a-votar': { pieza: 'borrador', de: [11.8, 1.2, 3.4], a: [7, 0.4, 3.4] },
  comentarios: { pieza: 'paises', de: [7, 0.4, 5.6], a: [11.8, 1.2, 5.6] },
  'a-programar': { pieza: 'borrador', de: [11.8, 0.9, 7.2], a: [-5.8, 0.3, 7.2] },
  'a-probar': { pieza: 'diseno', de: [-4, 0.3, -0.4], a: [-7.4, 0.5, 1.4] },
} as const satisfies Readonly<Record<string, { pieza: string; de: V3; a: V3 }>>;
type Camino = keyof typeof CAMINOS;

const losCaminos = ({ por }: Estado): readonly Solido[] =>
  Object.entries(CAMINOS).flatMap(([id, { pieza, de, a }]) =>
    flecha(`camino-${id}`, pieza, de, a, { radio: 0.13, arco: 0.2 }, { luz: id === por ? 1 : 0 }),
  );

const solidos = (estado: Estado): readonly Solido[] => [
  ...lasMesas(estado),
  ...elPleno(estado),
  ...laVuelta(estado),
  ...losCaminos(estado),
  ...laCarpeta(estado),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -7, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
