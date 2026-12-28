/**
 * Cuatro historias, cada una en su bandeja, hechas con las mismas fichas. Al compilar, la fuente encaja su pie en el
 * brazo izquierdo de quien la compila, y lo que sale nace pegado al derecho, con ese lenguaje en el pie. La fuente es
 * una sola ficha, y se cambia de sitio en cada compilación. Donde ha estado queda su hueco.
 *
 * Los lenguajes que ejecuta una máquina van en cartón, y los que escribe una persona, en papel.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const HISTORIAS = ['mudanza', 'pascal', 'gcc', 'caminos'] as const;
type Historia = (typeof HISTORIAS)[number];
export interface Estado {
  /** La historia que se cuenta. Las demás están enteras. */
  readonly historia?: Historia;
  /** Las fichas que ya hay en ella, y en qué compilación está la fuente. */
  readonly hay?: readonly string[];
  readonly vez?: number;
  readonly mira?: readonly string[];
}
export const REPOSO: Estado = {};
const paso = (historia: Historia, hay: readonly string[], vez: number, mira: readonly string[]): Estado => ({
  historia,
  hay,
  vez,
  mira,
});
const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  mudarse: [
    paso('mudanza', ['viejo'], 0, ['viejo']),
    paso('mudanza', ['viejo', 'fuente'], 0, ['fuente']),
    paso('mudanza', ['viejo', 'fuente', 'cruzado'], 0, ['cruzado']),
    paso('mudanza', ['viejo', 'fuente', 'cruzado', 'nuevo'], 1, ['nuevo']),
  ],
  'dos-semanas-en-casa': [
    paso('pascal', ['fuente'], 0, ['fuente']),
    paso('pascal', ['fuente', 'a-mano'], 0, ['a-mano']),
    paso('pascal', ['fuente', 'a-mano', 'primero'], 0, ['primero']),
  ],
  'tres-etapas': [
    paso('gcc', ['fuente', 'el-de-antes'], 0, ['el-de-antes']),
    paso('gcc', ['fuente', 'el-de-antes', 'una'], 0, ['una']),
    paso('gcc', ['fuente', 'el-de-antes', 'una', 'dos'], 1, ['dos']),
    paso('gcc', ['fuente', 'el-de-antes', 'una', 'dos', 'tres'], 2, ['tres', 'dos']),
  ],
  'dos-caminos': [
    paso('caminos', ['dudoso'], 0, ['dudoso']),
    paso('caminos', ['dudoso', 'fuente'], 0, ['fuente']),
    paso('caminos', ['dudoso', 'fuente', 'otro', 'aparte'], 0, ['aparte']),
    paso('caminos', ['dudoso', 'fuente', 'otro', 'aparte', 'comprobado'], 1, ['comprobado', 'dudoso']),
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/* — Las fichas ——————————————————————————————————————————————————————————————————— */

const CLARO = 0.35;
const SUELO = 0.4;
const CUERPO = 1.7;
const DE_ROTULO = 1.6;
/** «Pascal» no cabe en su brazo con la letra de los demás. */
const cuerpoDe = (texto: string): number => (texto.length > 5 ? 1.55 : CUERPO);
/** Lo que mide cada brazo, y lo mismo el pie. */
const ANCHO = 4.7;
const FONDO = 2.3;
const GRUESO = 0.9;
/** Lo que se separa una ficha de otra. Los tres trozos de una misma van pegados. */
const AIRE = 0.36;

/** El centro de una T, en brazos hacia la derecha y en renglones hacia quien mira. */
type Lugar = readonly [columna: number, renglon: number];
interface Ficha {
  readonly id: string;
  readonly de: string;
  readonly a: string;
  readonly en: string;
  readonly lugar: Lugar;
}
/** Los que se pueden ejecutar tal cual. */
const DE_MAQUINA: ReadonlySet<string> = new Set(['A', 'B', 'M', 'x86']);
const TROZOS = [
  ['de', -0.5, 0],
  ['a', 0.5, 0],
  ['en', 0, 1],
] as const;
/** El sitio y la medida de un trozo, con el aire solo por fuera de la T. */
const trozoDe = (
  cual: 'de' | 'a' | 'en',
  ancho: number,
): { readonly en: readonly [number, number]; readonly mide: readonly [number, number] } => {
  if (cual === 'en') return { en: [0, FONDO - AIRE / 2], mide: [ancho - AIRE, FONDO] };
  const lado = cual === 'de' ? -1 : 1;
  return { en: [(lado * (ancho - AIRE / 2)) / 2, 0], mide: [ancho - AIRE / 2, FONDO - AIRE] };
};

interface Bandeja {
  readonly rotulo: string;
  /** Su esquina de detrás, a la izquierda, y lo que mide en brazos y en renglones. */
  readonly esquina: readonly [x: number, z: number];
  readonly mide: readonly [columnas: number, renglones: number];
  /** Dónde va el rótulo: en un rincón que las fichas dejan libre. */
  readonly rotuloEn: Lugar;
  readonly fichas: readonly Ficha[];
  /** Dónde se pone la fuente en cada compilación. */
  readonly puestos: readonly Lugar[];
}
const AL_LADO = 1.4;
const DELANTE = 1.4;
const DERECHA = 6.7 * ANCHO + AL_LADO;
const BANDEJAS: Readonly<Record<Historia, Bandeja>> = {
  mudanza: {
    rotulo: 'BCPL se muda',
    esquina: [0, 0],
    mide: [6.7, 4.2],
    rotuloEn: [5.5, 3.5],
    fichas: [
      { id: 'viejo', de: 'BCPL', a: 'A', en: 'A', lugar: [2.6, 2.6] },
      { id: 'fuente', de: 'BCPL', a: 'B', en: 'BCPL', lugar: [2.6, 0.6] },
      { id: 'cruzado', de: 'BCPL', a: 'B', en: 'A', lugar: [4.1, 1.6] },
      { id: 'nuevo', de: 'BCPL', a: 'B', en: 'B', lugar: [5.6, 0.6] },
    ],
    puestos: [
      [1.1, 1.6],
      [2.6, 0.6],
    ],
  },
  caminos: {
    rotulo: 'dos caminos',
    esquina: [0, 4.2 * FONDO + DELANTE],
    mide: [6.7, 4.8],
    rotuloEn: [1.1, 4.3],
    fichas: [
      { id: 'otro', de: 'C', a: 'x86', en: 'x86', lugar: [2.6, 2.6] },
      { id: 'fuente', de: 'C', a: 'x86', en: 'C', lugar: [2.6, 0.6] },
      { id: 'aparte', de: 'C', a: 'x86', en: 'x86', lugar: [4.1, 1.6] },
      { id: 'comprobado', de: 'C', a: 'x86', en: 'x86', lugar: [5.6, 0.6] },
      { id: 'dudoso', de: 'C', a: 'x86', en: 'x86', lugar: [5.6, 3.2] },
    ],
    puestos: [
      [1.1, 1.6],
      [2.6, 0.6],
    ],
  },
  gcc: {
    rotulo: 'GCC, tres veces',
    esquina: [DERECHA, 0],
    mide: [8.2, 5.2],
    rotuloEn: [6.4, 4.5],
    fichas: [
      { id: 'el-de-antes', de: 'C++', a: 'x86', en: 'x86', lugar: [2.6, 3.6] },
      { id: 'fuente', de: 'C++', a: 'x86', en: 'C++', lugar: [4.1, 0.6] },
      { id: 'una', de: 'C++', a: 'x86', en: 'x86', lugar: [4.1, 2.6] },
      { id: 'dos', de: 'C++', a: 'x86', en: 'x86', lugar: [5.6, 1.6] },
      { id: 'tres', de: 'C++', a: 'x86', en: 'x86', lugar: [7.1, 0.6] },
    ],
    puestos: [
      [1.1, 2.6],
      [2.6, 1.6],
      [4.1, 0.6],
    ],
  },
  pascal: {
    rotulo: 'Pascal',
    esquina: [DERECHA + 3 * ANCHO, 5.2 * FONDO + DELANTE],
    mide: [5.2, 3.2],
    rotuloEn: [4.4, 2.6],
    fichas: [
      { id: 'fuente', de: 'Pascal', a: 'M', en: 'Pascal', lugar: [1.1, 0.6] },
      { id: 'a-mano', de: 'Pascal', a: 'M', en: 'otro', lugar: [2.6, 1.6] },
      { id: 'primero', de: 'Pascal', a: 'M', en: 'M', lugar: [4.1, 0.6] },
    ],
    puestos: [[1.1, 0.6]],
  },
};

const enLaMesa = ({ esquina }: Bandeja, [columna, renglon]: Lugar): readonly [x: number, z: number] => [
  esquina[0] + columna * ANCHO,
  esquina[1] + renglon * FONDO,
];

function ficha(
  bandeja: Bandeja,
  historia: Historia,
  { id, lugar, ...dice }: Ficha,
  mas: Mas,
): readonly Solido[] {
  const [x, z] = enLaMesa(bandeja, lugar);
  return TROZOS.map(([cual]) => {
    const { en, mide } = trozoDe(cual, ANCHO);
    return caja(
      `${historia}/${id}/${cual}`,
      `${historia}/${id}`,
      [x + en[0], SUELO, z + en[1]],
      [mide[0], GRUESO, mide[1]],
      DE_MAQUINA.has(dice[cual]) ? 'carton' : 'papel',
      { ...mas, impresos: [letra(dice[cual], cuerpoDe(dice[cual]))] },
    );
  });
}

function bandeja(historia: Historia, turno: number, estado: Estado): readonly Solido[] {
  const suya = BANDEJAS[historia];
  const { rotulo, esquina, mide, rotuloEn, fichas, puestos } = suya;
  const [ancho, fondo] = [mide[0] * ANCHO, mide[1] * FONDO];
  const esEsta = estado.historia === historia;
  const { hay, vez = puestos.length - 1, mira = [] } = esEsta ? estado : {};
  const donde = puestos[vez];
  const [rotuloX, rotuloZ] = enLaMesa(suya, rotuloEn);
  const mas: Mas = { aparte: [0, 1.2, 0], turno: turno * 0.2 };
  return [
    caja(
      historia,
      historia,
      [esquina[0] + ancho / 2, 0, esquina[1] + fondo / 2],
      [ancho, SUELO, fondo],
      'carton',
    ),
    caja(
      `rotulo-${historia}`,
      historia,
      [rotuloX, SUELO, rotuloZ],
      [rotulo.length * DE_ROTULO * 0.45 + 0.8, 0.06, FONDO - 0.4],
      'carton',
      { tono: CLARO, impresos: [letra(rotulo, DE_ROTULO)] },
    ),
    // El hueco que deja la fuente en cada sitio por el que ha pasado.
    ...puestos.flatMap((puesto, i) => {
      const [x, z] = enLaMesa(suya, puesto);
      return TROZOS.map(([cual, dx, dz]) =>
        caja(
          `${historia}/puesto-${String(i)}/${cual}`,
          historia,
          [x + dx * ANCHO, SUELO, z + dz * FONDO],
          [ANCHO, 0.04, FONDO],
          'carton',
          { tono: -0.3 },
        ),
      );
    }),
    ...fichas
      .filter(({ id }) => hay === undefined || hay.includes(id))
      .flatMap((una) =>
        ficha(suya, historia, una.id === 'fuente' && donde !== undefined ? { ...una, lugar: donde } : una, {
          ...mas,
          luz: mira.includes(una.id) ? 1 : 0,
        }),
      ),
  ];
}

/* — Cómo se lee una ficha ———————————————————————————————————————————————————————— */

const LEYENDA = { x: DERECHA + 1.35 * ANCHO, z: 5.2 * FONDO + DELANTE + 0.6 * FONDO, ancho: 5.7 } as const;
const DICE = { de: 'lee', a: 'escribe', en: 'está en' } as const;

const leyenda: readonly Solido[] = [
  caja('t', 't', [LEYENDA.x, 0, LEYENDA.z + FONDO], [2 * LEYENDA.ancho + 0.8, SUELO, 3.2 * FONDO], 'carton', {
    tono: 0.15,
  }),
  ...TROZOS.map(([cual], turno) => {
    const { en, mide } = trozoDe(cual, LEYENDA.ancho);
    return caja(
      `t/${cual}`,
      `t/${cual}`,
      [LEYENDA.x + en[0], SUELO, LEYENDA.z + en[1]],
      [mide[0], GRUESO, mide[1]],
      cual === 'de' ? 'papel' : 'carton',
      { aparte: [0, 1.2, 0], turno: 0.8 + turno * 0.1, impresos: [letra(DICE[cual], CUERPO)] },
    );
  }),
];

const solidos = (estado: Estado): readonly Solido[] => [
  ...HISTORIAS.flatMap((historia, turno) => bandeja(historia, turno, estado)),
  ...leyenda,
];

const POSE = conCamara(solidos(REPOSO), { grados: 0, altura: 58 }).pose;
// La misma en todos los pasos, para que el dibujo no dé saltos.
export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: solidos(estado) });
