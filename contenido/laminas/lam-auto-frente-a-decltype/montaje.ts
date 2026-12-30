/**
 * En medio, la memoria: `numero`, con tres maneras de nombrarlo encima, y `datos`. Delante está lo que hace `auto`, que
 * es un objeto nuevo cada vez. Detrás, lo que hace `decltype(auto)`, que es otro nombre para lo que ya había.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import {
  bandeja,
  caja,
  celdas,
  conCamara,
  flecha,
  letra,
  pasosDe,
  tarjeta,
} from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

const CUALES = ['otra', 'parentesis', 'movida', 'datos'] as const;
type Cual = (typeof CUALES)[number];
type Hecha = `${'auto' | 'decltype'}/${Cual}`;

export interface Estado {
  readonly hechas: readonly Hecha[];
  /** De qué se habla. */
  readonly mira?: string;
}

const TODAS = CUALES.flatMap((cual): readonly Hecha[] => [`auto/${cual}`, `decltype/${cual}`]);
export const REPOSO: Estado = { hechas: TODAS };

export const estadoDelPaso = pasosDe<Estado>({
  parentesis: [
    { hechas: [], mira: 'expresion/parentesis' },
    { hechas: ['auto/parentesis'], mira: 'auto/parentesis' },
    { hechas: ['auto/parentesis', 'decltype/parentesis'], mira: 'decltype/parentesis' },
  ],
  'se-pierde': [
    { hechas: ['auto/otra'], mira: 'auto/otra' },
    { hechas: ['auto/otra', 'auto/datos'], mira: 'auto/datos' },
    { hechas: ['auto/otra', 'auto/datos', 'decltype/otra'], mira: 'decltype/otra' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
const CUERPO = 1.2;
const PASO = 9;
const X: Readonly<Record<Cual, number>> = { otra: -PASO, parentesis: 0, movida: PASO, datos: 18.8 };
const Z = { decltype: -7.5, memoria: 0, auto: 6.6 } as const;
/** Lo de detrás está más lejos, y lleva la letra un poco más grande. */
const CUERPO_DE_DETRAS = 1.36;
const ALTO_DEL_NUMERO = 1.8;

const NOMBRE = {
  otra: ['otra'],
  parentesis: ['(numero)'],
  movida: ['std::move', '(numero)'],
} as const;
const COPIA = { otra: 'int', parentesis: 'int', movida: 'int', datos: 'int*' } as const;
const TIPO = { otra: 'int const&', parentesis: 'int&', movida: 'int&&' } as const;
/** Lo que llevaba la expresión y no pasa al objeto nuevo. */
const SE_PIERDE: Readonly<Record<Cual, readonly string[]>> = {
  otra: ['const', '&'],
  parentesis: [],
  movida: [],
  datos: ['3'],
};

/** `numero` es un objeto solo, y sobre él hay tres fichas, una por cada manera de escribirlo. */
function memoria({ mira }: Estado): readonly Solido[] {
  const luz = (cual: Cual): number => (mira === `expresion/${cual}` ? 1 : 0);
  const numero = caja(
    'numero',
    'expresion',
    [X.parentesis, SUELO, Z.memoria],
    [PASO * 3 - 0.6, ALTO_DEL_NUMERO, 6.4],
    'cobre',
    { impresos: [letra('numero   7', CUERPO, [0, 2.2])] },
  );
  const fichas = (['otra', 'parentesis', 'movida'] as const).map((cual) =>
    tarjeta(
      `ficha-${cual}`,
      `expresion/${cual}`,
      [X[cual], SUELO + ALTO_DEL_NUMERO, Z.memoria - 1.1],
      { renglones: NOMBRE[cual], cuerpo: 1.25, ancho: 6.6, fondo: 3.8 },
      { luz: luz(cual), aparte: [0, 1.6, 0], turno: 0 },
    ),
  );
  const datos = celdas('datos', 'expresion/datos', {
    celdas: ['4', '6', '8'].map((texto) => ({ texto, luz: luz('datos'), material: 'cobre' as const })),
    centro: [X.datos, SUELO, Z.memoria + 1.9],
    mide: [2.8, ALTO_DEL_NUMERO, 2.4],
    cuerpo: CUERPO,
  });
  const nombre = tarjeta(
    'ficha-datos',
    'expresion/datos',
    [X.datos, SUELO, Z.memoria - 2.1],
    { renglones: ['datos'], cuerpo: 1.3, ancho: 8.7, fondo: 2 },
    { luz: luz('datos') },
  );
  const suyos = [numero, ...fichas, ...datos, nombre];
  return [bandeja('bandeja-de-la-memoria', 'expresion', suyos, { margen: 0.6, grosor: SUELO }), ...suyos];
}

/** Un objeto nuevo: una caja con su valor dentro. Al hacerla, lo que no ha podido entrar se queda caído a su lado. */
function conAuto({ hechas, mira }: Estado): readonly Solido[] {
  return CUALES.flatMap((cual): readonly Solido[] => {
    const id = `auto/${cual}` as const;
    const hecha = hechas.includes(id);
    const luz = mira === id ? 1 : 0;
    const x = X[cual];
    return [
      caja(`hueco-${cual}`, id, [x, SUELO, Z.auto], [7.6, 0.12, 3.8], 'estaño'),
      caja(
        `copia-${cual}`,
        id,
        [x, SUELO + 0.12, Z.auto],
        [6.6, hecha ? ALTO_DEL_NUMERO : 0.05, 2.8],
        'cobre',
        {
          luz,
          aparte: [0, 1.6, 0],
          turno: 0.4,
          impresos: hecha ? [letra(cual === 'datos' ? COPIA[cual] : `${COPIA[cual]}  7`, CUERPO)] : [],
        },
      ),
      ...(hecha ? SE_PIERDE[cual] : []).map((texto, i) =>
        tarjeta(
          `perdido-${cual}-${String(i)}`,
          id,
          [x + (i - (SE_PIERDE[cual].length - 1) / 2) * 4.6, SUELO, Z.auto + 3],
          { renglones: [texto], cuerpo: 1.1, ancho: 2.6, fondo: 1.7, grosor: 0.2, material: 'plastico' },
          { giro: [0, i === 0 ? 10 : -8, 0] },
        ),
      ),
      ...(cual === 'datos'
        ? flecha(
            'al-primero',
            id,
            [x - 1.6, SUELO + ALTO_DEL_NUMERO, Z.auto - 1.4],
            [x - 2.95, SUELO + ALTO_DEL_NUMERO / 2, Z.memoria + 3.1],
            { tendida: hecha, arco: 0.8 },
          )
        : []),
    ];
  });
}

/** Otro nombre para el mismo objeto: una ficha con un hilo que llega hasta él. */
function conDecltype({ hechas, mira }: Estado): readonly Solido[] {
  return CUALES.flatMap((cual): readonly Solido[] => {
    const id = `decltype/${cual}` as const;
    const hecha = hechas.includes(id);
    const luz = mira === id ? 1 : 0;
    const x = X[cual];
    if (cual === 'datos')
      return [
        ...celdas(
          'array-vacio',
          id,
          {
            celdas: ['', '', ''].map(() => ({ material: 'plastico' as const, luz })),
            centro: [x, SUELO, Z.decltype - 2.1],
            mide: [2.8, hecha ? 0.7 : 0.1, 1.5],
          },
          { aparte: [0, 1.6, 0], turno: 0.8 },
        ),
        tarjeta(
          'tipo-datos',
          id,
          [x, SUELO, Z.decltype + 0.8],
          {
            renglones: hecha ? ['int[3]', 'no compila'] : ['…'],
            cuerpo: CUERPO_DE_DETRAS,
            ancho: 8.7,
            fondo: 3.6,
          },
          { luz, aparte: [0, 1.6, 0], turno: 0.8 },
        ),
      ];
    return [
      caja(`tipo-${cual}`, id, [x, SUELO, Z.decltype], [8.7, 0.4, 3], 'papel', {
        luz,
        aparte: [0, 1.6, 0],
        turno: 0.8,
        impresos: [letra(hecha ? TIPO[cual] : '…', 1.34)],
      }),
      ...flecha(
        `hasta-numero-${cual}`,
        id,
        [x, SUELO + 0.4, Z.decltype + 1.3],
        [x, SUELO + ALTO_DEL_NUMERO * 0.7, Z.memoria - 3.2],
        { tendida: hecha, arco: 0.8 },
      ),
    ];
  });
}

/** Una bandeja por cada manera de declarar, con lo que se ha escrito a la izquierda del `=`. */
const fila = (
  id: 'auto' | 'decltype',
  renglones: readonly string[],
  suyos: readonly Solido[],
): readonly Solido[] => {
  const cartel = tarjeta(
    `cartel-${id}`,
    id,
    [X.otra - 8.8, SUELO, Z[id]],
    { renglones, cuerpo: CUERPO_DE_DETRAS, ancho: 7.2, fondo: 4.4, material: 'resina' },
    { aparte: [0, 1.6, 0], turno: id === 'auto' ? 0.4 : 0.8 },
  );
  const todos = [cartel, ...suyos];
  const enElSuelo = todos.filter(({ forma }) => forma === 'caja');
  return [bandeja(`bandeja-${id}`, id, enElSuelo, { margen: 0.6, grosor: SUELO }), ...todos];
};

const solidos = (estado: Estado): readonly Solido[] => [
  ...memoria(estado),
  ...fila('auto', ['auto', 'x ='], conAuto(estado)),
  ...fila('decltype', ['decltype', '(auto)', 'x ='], conDecltype(estado)),
];

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
