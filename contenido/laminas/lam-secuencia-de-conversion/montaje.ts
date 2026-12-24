/**
 * Un tablero que se lee de izquierda a derecha. Arriba, los cuatro pasos que admite la norma. Debajo, dos conversiones
 * con una casilla por paso, para que se vea cuáles se quedan vacías. Delante, una secuencia con una conversión propia en
 * medio, y a la derecha, una escalera con quién gana.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

type Fila = 'puntero' | 'letra' | 'propia';

export interface Estado {
  readonly mira?: string;
  /** La conversión que se está haciendo y cuántas fichas van. Las demás están enteras. */
  readonly haciendo?: Fila;
  readonly van: number;
  /** Los pasos de la norma que se han usado, de 1 a 4. */
  readonly usados: readonly number[];
  readonly texto?: 'bool' | 'los-dos' | 'gana-bool';
}

export const REPOSO: Estado = { van: 0, usados: [] };
export const estadoDelPaso = pasosDe<Estado>({
  'un-puntero': [
    { mira: 'puntero/leer', haciendo: 'puntero', van: 1, usados: [1] },
    { mira: 'puntero/base', haciendo: 'puntero', van: 2, usados: [1, 2] },
    { mira: 'puntero/const', haciendo: 'puntero', van: 3, usados: [1, 2, 4] },
    { mira: 'estandar', van: 3, usados: [1, 2, 4] },
  ],
  'un-numero': [
    { mira: 'propia/antes', haciendo: 'propia', van: 1, usados: [] },
    { mira: 'propia/tuya', haciendo: 'propia', van: 2, usados: [] },
    { mira: 'propia/despues', haciendo: 'propia', van: 3, usados: [] },
  ],
  'un-texto': [
    { mira: 'estandar/categoria', van: 0, usados: [1] },
    { mira: 'rangos/conversion', van: 0, usados: [1, 2], texto: 'bool' },
    { mira: 'rangos/usuario', van: 0, usados: [1, 2], texto: 'los-dos' },
    { mira: 'rangos', van: 0, usados: [1, 2], texto: 'gana-bool' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.3;
/** Las columnas del tablero: el rótulo y los cuatro pasos. Cada una mide lo que pide su nombre. */
const ANCHOS = [7.4, 8, 7.2, 9.6, 10.4] as const;
const LARGO = ANCHOS.reduce((suma, ancho) => suma + ancho, 0);
const IZQUIERDA = -26.8;
const DERECHA = IZQUIERDA + LARGO;
/** El centro de una columna. La 0 es la de los rótulos. */
const x = (columna: number): number =>
  IZQUIERDA + ANCHOS.slice(0, columna).reduce((suma, ancho) => suma + ancho, 0) + (ANCHOS[columna] ?? 0) / 2;
const HONDO = 4.3;
const Z = { estandar: -6.6, puntero: -2.3, letra: 2, propia: 7.8 } as const;
const ESCALERA = { x: DERECHA + 6.1, ancho: 10.2 } as const;

/** Lo que se levanta al despiezar sube a la vez, y así nada tapa la letra de detrás. */
const SUBE: Mas = { aparte: [0, 1.6, 0], turno: 0.3 };

const PASOS = [
  ['categoria', 'categoría'],
  ['valor', 'valor'],
  ['excepciones', 'excepciones'],
  ['calificacion', 'calificación'],
] as const;

const rotulo = (cual: 'estandar' | 'puntero' | 'letra', renglones: readonly string[]): Solido =>
  caja(`rotulo-${cual}`, cual, [x(0), SUELO + 0.2, Z[cual]], [ANCHOS[0] - 0.4, 0.4, HONDO - 0.5], 'resina', {
    ...SUBE,
    impresos: renglones.map((texto, i) =>
      cual === 'estandar'
        ? letra(texto, 1.36, [0, (i - 0.5) * 1.6], { letra: 'interfaz' })
        : letra(texto, CUERPO, [0, (i - 0.5) * 1.6]),
    ),
  });

function estandar({ mira, usados }: Estado): readonly Solido[] {
  return [
    caja(
      'suelo-estandar',
      'estandar',
      [IZQUIERDA + LARGO / 2, 0, Z.puntero],
      [LARGO + 0.6, SUELO, 3 * HONDO + 0.6],
      'carton',
    ),
    rotulo('estandar', ['estándar', '4 pasos']),
    ...PASOS.map(([cual, nombre], i) =>
      caja(
        `paso-${cual}`,
        `estandar/${cual}`,
        [x(i + 1), SUELO, Z.estandar],
        [(ANCHOS[i + 1] ?? 0) - 0.3, 0.6, HONDO - 0.5],
        'cobre',
        {
          ...SUBE,
          luz: usados.includes(i + 1) ? (mira === 'estandar' || mira === `estandar/${cual}` ? 1 : 0.45) : 0,
          impresos: [
            letra(String(i + 1), 1.4, [0, -0.85], { letra: 'interfaz' }),
            letra(nombre, 1.35, [0, 0.8], { letra: 'interfaz' }),
          ],
        },
      ),
    ),
  ];
}

/** Las fichas de cada conversión: qué pieza es, qué paso gasta y el tipo que se tiene al salir de ella. */
const FILAS = {
  puntero: {
    escrito: ['a =', 'perro;'],
    fichas: [
      ['leer', 1, ['Perro*']],
      ['base', 2, ['Animal*']],
      ['const', 4, ['Animal', 'const*']],
    ],
  },
  letra: {
    escrito: ['n =', 'letra;'],
    fichas: [
      ['leer', 1, ['char']],
      ['convertir', 2, ['double']],
    ],
  },
} as const;
const FICHA = 5.8;

function conversion(cual: 'puntero' | 'letra', { mira, haciendo, van }: Estado): readonly Solido[] {
  const { escrito, fichas } = FILAS[cual];
  const llevan = haciendo === cual ? van : fichas.length;
  return [
    caja(`fila-${cual}`, cual, [IZQUIERDA + LARGO / 2, SUELO, Z[cual]], [LARGO, 0.2, HONDO - 0.2], 'carton', {
      tono: 0.2,
    }),
    rotulo(cual, escrito),
    ...PASOS.map((_, i) =>
      caja(
        `${cual}-casilla-${String(i + 1)}`,
        cual,
        [x(i + 1), SUELO + 0.2, Z[cual]],
        [(ANCHOS[i + 1] ?? 0) - 0.9, 0.08, HONDO - 0.9],
        'estaño',
      ),
    ),
    ...fichas.flatMap(([id, paso, renglones], i): readonly Solido[] => {
      const hecha = i < llevan;
      const antes = fichas[i - 1]?.[1] ?? 0;
      return [
        caja(
          `${cual}-${id}`,
          `${cual}/${id}`,
          [x(paso), SUELO + 0.28, Z[cual]],
          [FICHA + 0.4, hecha ? 0.7 : 0.1, HONDO - 1.1],
          'papel',
          {
            ...SUBE,
            luz: mira === `${cual}/${id}` ? 1 : 0,
            impresos: (hecha ? renglones : ['…']).map((texto, j, todos) =>
              letra(texto, CUERPO, [0, (j - (todos.length - 1) / 2) * 1.5]),
            ),
          },
        ),
        ...flecha(
          `${cual}-hacia-${id}`,
          `${cual}/${id}`,
          [x(antes) + (antes === 0 ? 3 : FICHA / 2), SUELO + 0.8, Z[cual]],
          [x(paso) - FICHA / 2, SUELO + 0.8, Z[cual]],
          { tendida: hecha, arco: paso - antes > 1 ? 1.8 : 0.7 },
          SUBE,
        ),
      ];
    }),
  ];
}

const DE_LA_TUYA = [
  { cual: 'antes', x: -21.2, ancho: 10.6 },
  { cual: 'tuya', x: -6.9, ancho: 13.4 },
  { cual: 'despues', x: 8.6, ancho: 12.8 },
] as const;

/** Lo que hay entre un renglón de la tarjeta de en medio y el siguiente. */
const ENTRE_NOMBRES = 1.6;

function propia({ mira, haciendo, van }: Estado): readonly Solido[] {
  const llevan = haciendo === 'propia' ? van : 3;
  const renglones = {
    antes: ['estándar', 'int a double'],
    // Son dos conversiones distintas: a una le llega lo de la izquierda, y de la otra sale lo de la derecha.
    tuya: ['la tuya', 'Celsius(double)', 'operator double'],
    despues: ['estándar', 'double a float'],
  } as const;
  const altoDe = (cual: (typeof DE_LA_TUYA)[number]['cual']): number => (cual === 'tuya' ? 1.6 : 0.6);
  return [
    caja('suelo-propia', 'propia', [IZQUIERDA + LARGO / 2, 0, Z.propia], [LARGO + 0.6, SUELO, 6.4], 'carton'),
    ...DE_LA_TUYA.flatMap(({ cual, x: enX, ancho }, i): readonly Solido[] => {
      const puesta = i < llevan;
      const antes = DE_LA_TUYA[i - 1];
      return [
        tarjeta(
          `propia-${cual}`,
          `propia/${cual}`,
          [enX, SUELO, Z.propia],
          {
            renglones: puesta ? renglones[cual] : ['…'],
            cuerpo: CUERPO,
            ancho,
            fondo: 4,
            grosor: puesta ? altoDe(cual) : 0.15,
            material: cual === 'tuya' ? 'cobre' : 'papel',
          },
          { ...SUBE, luz: mira === `propia/${cual}` ? 1 : 0 },
        ),
        ...(antes === undefined
          ? []
          : flecha(
              `propia-${antes.cual}-${cual}`,
              `propia/${cual}`,
              [
                antes.x + antes.ancho / 2 - 0.3,
                SUELO + altoDe(antes.cual),
                Z.propia + (i - 1) * ENTRE_NOMBRES,
              ],
              [enX - ancho / 2 + 0.3, SUELO + altoDe(cual), Z.propia + (i - 1) * ENTRE_NOMBRES],
              { tendida: puesta, arco: 0.8 },
              SUBE,
            )),
      ];
    }),
  ];
}

/** El nombre, un ejemplo y el cuerpo de cada uno: los de detrás están más lejos y llevan la letra más grande. */
const RANGOS = [
  ['exacta', 'exacta', 'int a int', 1.45, 1.4],
  ['promocion', 'promoción', 'char a int', 1.4, 1.34],
  ['conversion', 'conversión', 'int a double', 1.35, 1.28],
  ['usuario', 'usuario', 'texto a string', 1.3, 1.2],
  ['puntos', 'f(...)', 'lo que sea', 1.3, 1.2],
] as const;
/** La escalera ocupa lo mismo de hondo que todo lo demás. */
const [ATRAS, DELANTE] = [Z.estandar - HONDO / 2 - 0.3, Z.propia + 3.2];
const HUELLA = (DELANTE - ATRAS) / RANGOS.length;
const altoDel = (rango: number): number => (RANGOS.length - rango) * 0.8;
const zDel = (rango: number): number => ATRAS + (rango + 0.5) * HUELLA;

/** El mejor, detrás y más alto. */
function escalera({ mira, texto }: Estado): readonly Solido[] {
  return [
    caja(
      'suelo-rangos',
      'rangos',
      [ESCALERA.x, 0, (ATRAS + DELANTE) / 2],
      [ESCALERA.ancho + 0.8, SUELO, DELANTE - ATRAS],
      'carton',
    ),
    ...RANGOS.map(([cual, nombre, ejemplo, delNombre, delEjemplo], i) => {
      const compite =
        (cual === 'conversion' && texto !== undefined) ||
        (cual === 'usuario' && texto !== undefined && texto !== 'bool');
      const gana = texto === 'gana-bool' && cual === 'conversion';
      const deQue = texto !== undefined && cual === 'conversion' ? 'texto a bool' : ejemplo;
      return caja(
        `rango-${cual}`,
        `rangos/${cual}`,
        [ESCALERA.x, SUELO, zDel(i)],
        [ESCALERA.ancho, altoDel(i), HUELLA - 0.05],
        'aluminio',
        {
          tono: i % 2 === 0 ? 0 : -0.12,
          luz: gana || mira === `rangos/${cual}` ? 1 : compite ? 0.3 : 0,
          aparte: [0, (RANGOS.length - i) * 0.4, 0],
          turno: 0,
          impresos: [
            letra(nombre, delNombre, [0, -0.8], { letra: 'interfaz' }),
            letra(deQue, delEjemplo, [0, 0.8], { letra: 'interfaz' }),
          ],
        },
      );
    }),
  ];
}

function solidos(estado: Estado): readonly Solido[] {
  const { texto, mira } = estado;
  const canto = ESCALERA.x - ESCALERA.ancho / 2;
  return [
    ...escalera(estado),
    ...estandar(estado),
    ...conversion('puntero', estado),
    ...conversion('letra', estado),
    ...propia(estado),
    ...flecha(
      'la-estandar',
      'estandar',
      [DERECHA - 0.2, SUELO + 0.2, zDel(2)],
      [canto + 0.2, SUELO + altoDel(2), zDel(2)],
      { tendida: mira === undefined || texto !== undefined, arco: 0.9 },
    ),
    ...flecha(
      'la-tuya',
      'propia',
      [DERECHA - 0.2, SUELO + 0.2, Z.propia - 1.4],
      [canto + 0.2, SUELO + altoDel(3), zDel(3) + 0.6],
      { tendida: mira === undefined || (texto !== undefined && texto !== 'bool'), arco: 0.9 },
    ),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 54 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
