/**
 * Un canal por el que baja una bola, con tres desvíos. Si la respuesta es 0, la bola cae al cajón que hay delante. Si es
 * 1, sigue. En cada cajón están las dos memorias, la de la CPU a la izquierda y la de la GPU a la derecha, y lo que las
 * páginas pueden hacer entre ellas en esa clase.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, cartela, conCamara, enFila, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Pregunta = 'fallar' | 'cualquiera' | 'tablas';
type Clase = 'limitada' | 'gestionada' | 'software' | 'hardware';

export interface Estado {
  /** Dónde está la bola. `null` antes de soltarla. */
  readonly bola: Pregunta | Clase | null;
}

export const REPOSO: Estado = { bola: null };

export const estadoDelPaso = pasosDe<Estado>({
  'este-portatil': (['fallar', 'cualquiera', 'tablas', 'software'] as const).map((bola) => ({ bola })),
}) satisfies EstadoDelPaso<Estado>;

/** Lo que contesta este portátil. Con un 0, la bola se sale del canal. */
const PREGUNTAS: readonly { readonly id: Pregunta; readonly dice: string; readonly vale: 0 | 1 }[] = [
  { id: 'fallar', dice: '¿sabe fallar?', vale: 1 },
  { id: 'cualquiera', dice: '¿con malloc?', vale: 1 },
  { id: 'tablas', dice: '¿una tabla?', vale: 0 },
];
const CLASES: readonly { readonly id: Clase; readonly dice: string }[] = [
  { id: 'limitada', dice: 'limitada' },
  { id: 'gestionada', dice: 'la gestionada' },
  { id: 'software', dice: 'toda, HMM' },
  { id: 'hardware', dice: 'toda, ATS' },
];

const PASO = 8.7;
/** El centro de cada cajón. Los tres primeros están delante de su pregunta. */
const xDe = (cual: number): number => (cual - 1.5) * PASO;
const CANAL_Z = -3.6;
const CAJON_Z = 2.4;
/** El canal baja de izquierda a derecha, un poco en cada tramo. */
const altoEn = (x: number): number => 2.2 - (x + 17) * 0.045;

const seHaContestado = (cual: number, { bola }: Estado): boolean =>
  bola !== null &&
  cual <= PREGUNTAS.findIndex(({ id }) => id === bola || (bola === 'software' && id === 'tablas'));

/** Un tramo de canal: el fondo y dos bordes, con sus patas. */
function tramo(id: string, desde: number, hasta: number): readonly Solido[] {
  const x = (desde + hasta) / 2;
  const y = altoEn(x);
  const grados = (-Math.atan(0.045) * 180) / Math.PI;
  const listones = [
    [0, 0, 1.5, 0.16],
    [-0.7, 0.16, 0.14, 0.35],
    [0.7, 0.16, 0.14, 0.35],
  ] as const;
  return [
    ...listones.map(([z, sube, ancho, alto], i) =>
      caja(`${id}/${String(i)}`, null, [x, y + sube, CANAL_Z + z], [hasta - desde, alto, ancho], 'carton', {
        giro: [0, 0, grados],
      }),
    ),
    ...[desde + 0.5, hasta - 0.5].map((pata, i) =>
      caja(`${id}/pata-${String(i)}`, null, [pata, -0.3, CANAL_Z], [0.3, altoEn(pata) + 0.3, 1], 'aluminio'),
    ),
  ];
}

/** Una pregunta: el poste, la aguja que desvía la bola y la rampa que baja al cajón. */
function desvio(cual: number, estado: Estado): readonly Solido[] {
  const una = PREGUNTAS[cual];
  if (una === undefined) return [];
  const { id, dice, vale } = una;
  const x = xDe(cual);
  const y = altoEn(x);
  const contestada = seHaContestado(cual, estado);
  const suena = estado.bola === id;
  // La aguja cruza el canal si hay que salirse, y se pega al borde de delante si hay que seguir.
  const giro = contestada ? (vale === 1 ? 0 : 52) : 26;
  const cartel = (numero: 0 | 1, en: V3): Solido =>
    caja(`${id}/vale-${String(numero)}`, id, en, [1.3, 0.2, 1.3], 'papel', {
      giro: [50, 0, 0],
      luz: contestada && vale === numero ? 1 : 0,
      impresos: [letra(String(numero), 1.25)],
    });
  return [
    caja(`${id}/rampa`, id, [x + 0.4, y / 2 - 0.12, CANAL_Z + 2], [1.5, 0.16, 3.1], 'carton', {
      giro: [36, 0, 0],
    }),
    caja(`${id}/aguja`, id, [x + 0.35, y + 0.16, CANAL_Z + 0.35], [1.9, 0.5, 0.16], 'oro', {
      giro: [0, giro, 0],
    }),
    {
      id: `${id}/eje`,
      pieza: id,
      forma: 'cilindro',
      en: [x + 0.35, y, CANAL_Z + 0.35],
      mide: [0.34, 0.85, 0.34],
      material: 'oro',
    },
    cartel(0, [x - 1.1, 0.75, CANAL_Z + 2.3]),
    cartel(1, [x + 3.1, y + 0.55, CANAL_Z + 0.4]),
    ...cartela(
      `${id}/dice`,
      id,
      [x, 0, CANAL_Z - 1.5],
      { renglones: [dice], cuerpo: 0.88, ancho: 7.6, alza: y + 0.9 },
      { luz: suena ? 0.8 : 0 },
    ),
  ];
}

const MEMORIA = 2.55;
/** Una hoja en una de las dos memorias, o a medio camino con `sitio` 0. */
const hoja = (
  id: string,
  pieza: string,
  [x, z]: readonly [number, number],
  {
    sitio,
    alto = 0,
    luz = 0,
    material = 'papel',
  }: Partial<Pick<Solido, 'luz' | 'material'>> & {
    readonly sitio: -1 | 0 | 1;
    readonly alto?: number;
  },
): Solido =>
  caja(id, pieza, [x + sitio * MEMORIA, 0.65 + alto, z], [1.5, 0.14, 1.5], material, {
    luz,
    aparte: [0, 1.1, 0],
    turno: 0.4,
  });

/** Lo que se puede hacer con las páginas en cada clase. */
function loSuyo(clase: Clase, x: number, luz: number): readonly Solido[] {
  const z = CAJON_Z - 0.9;
  const suya = (id: string, que: Parameters<typeof hoja>[3], corre = 0): Solido =>
    hoja(`${clase}/${id}`, clase, [x, z + corre], { luz, ...que });
  const puente = (id: string, tablas: readonly (-1 | 0 | 1)[]): readonly Solido[] =>
    tablas.map((lado) =>
      caja(
        `${clase}/${id}/${String(lado)}`,
        clase,
        [x + lado * MEMORIA, 0.2, z + 1.9],
        [1.7, 0.5, 0.9],
        'laca',
        {
          tono: 0.2,
          luz: luz * 0.5,
        },
      ),
    );
  const vaDeUnaAOtra = (id: string, corre: number, tendida = true): readonly Solido[] =>
    flecha(
      `${clase}/${id}`,
      clase,
      [x - MEMORIA + 0.8, 0.9, z + corre],
      [x + MEMORIA - 0.8, 0.9, z + corre],
      { arco: 1, radio: 0.11, tendida },
      { luz },
    );
  switch (clase) {
    case 'limitada':
      // Todas en la GPU, que se suben de golpe.
      return [
        ...enFila(6, 0.17).map(([, ,], i) => suya(`todas/${String(i)}`, { sitio: 1, alto: i * 0.17 })),
        // Un aspa sobre la memoria de la CPU: mientras corre un kernel, no se toca.
        ...([45, -45] as const).map((grados) =>
          caja(`${clase}/aspa/${String(grados)}`, clase, [x - MEMORIA, 0.65, z], [2.7, 0.3, 0.4], 'oxido', {
            giro: [0, grados, 0],
          }),
        ),
      ];
    case 'gestionada':
      // Las pedidas con CUDA van y vienen. Las de malloc no salen de la RAM.
      return [
        suya('suya', { sitio: 1, material: 'oro' }),
        suya('de-malloc/0', { sitio: -1, luz: 0 }),
        suya('de-malloc/1', { sitio: -1, alto: 0.17, luz: 0 }),
        ...vaDeUnaAOtra('va', 0),
      ];
    case 'software':
      // Cualquiera se muda, y hay una tabla en cada lado.
      return [
        suya('en-la-ram', { sitio: -1 }),
        suya('en-la-gpu', { sitio: 1 }),
        ...vaDeUnaAOtra('va', -0.4),
        ...puente('tabla', [-1, 1]),
      ];
    case 'hardware':
      // Nadie se mueve: cada lado lee donde está, y la tabla es una.
      return [
        suya('en-la-ram', { sitio: -1 }),
        suya('en-la-gpu', { sitio: 1 }),
        caja(`${clase}/enlace`, clase, [x, 0.3, z], [2 * MEMORIA - 2, 0.35, 1.3], 'cobre', {
          luz: luz * 0.6,
        }),
        ...puente('tabla', [0]),
      ];
  }
}

/** Un cajón con sus dos memorias y su nombre delante. */
function cajon(cual: number, { bola }: Estado): readonly Solido[] {
  const una = CLASES[cual];
  if (una === undefined) return [];
  const { id, dice } = una;
  const x = xDe(cual);
  const luz = bola === id ? 1 : 0;
  return [
    caja(`${id}/suelo`, id, [x, -0.3, CAJON_Z], [8, 0.3, 5.6], 'carton', { tono: luz === 1 ? 0.3 : 0 }),
    ...([-1, 1] as const).map((lado) =>
      caja(
        `${id}/memoria/${String(lado)}`,
        id,
        [x + lado * MEMORIA, 0, CAJON_Z - 0.9],
        [2.3, 0.65, 2.5],
        lado === -1 ? 'plastico' : 'silicio',
      ),
    ),
    ...loSuyo(id, x, luz),
    ...cartela(
      `${id}/dice`,
      id,
      [x, 0, CAJON_Z + 2.4],
      { renglones: [dice], cuerpo: 0.88, ancho: 7.6 },
      { luz: luz * 0.8 },
    ),
  ];
}

function bola({ bola: donde }: Estado): Solido {
  const MIDE = 1.05;
  const enCanal = (x: number): V3 => [x, altoEn(x) + 0.16, CANAL_Z];
  const clase = CLASES.findIndex(({ id }) => id === donde);
  const pregunta = PREGUNTAS.findIndex(({ id }) => id === donde);
  const en: V3 =
    clase >= 0 ? [xDe(clase), 0, CAJON_Z - 0.9] : enCanal(pregunta >= 0 ? xDe(pregunta) - 0.9 : xDe(0) - 3.4);
  return {
    id: 'bola',
    ...(donde !== null && { pieza: donde }),
    forma: 'esfera',
    en,
    mide: [MIDE, MIDE, MIDE],
    material: 'dato',
    luz: 1,
  };
}

export const montaje = (estado: Estado): Montaje =>
  conCamara(
    [
      ...tramo('canal-0', xDe(0) - 4.2, xDe(0) + PASO / 2),
      ...tramo('canal-1', xDe(1) - PASO / 2, xDe(1) + PASO / 2),
      ...tramo('canal-2', xDe(2) - PASO / 2, xDe(3) + 1.6),
      ...PREGUNTAS.flatMap((_, i) => desvio(i, estado)),
      ...CLASES.flatMap((_, i) => cajon(i, estado)),
      // Quien contesta que sí a las tres cae al final del canal.
      caja(
        'tablas/ultima-rampa',
        'tablas',
        [xDe(3), altoEn(xDe(3)) / 2 - 0.12, CANAL_Z + 2],
        [1.5, 0.16, 3.1],
        'carton',
        {
          giro: [36, 0, 0],
        },
      ),
      bola(estado),
    ],
    { grados: -10, altura: 40 },
  );
