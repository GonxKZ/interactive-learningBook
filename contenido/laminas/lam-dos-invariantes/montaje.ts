/**
 * Una escalera de tres rellanos, con un tipo en cada columna. Arriba, lo que no puede existir nunca. En el de en medio,
 * lo que puede estar mal un momento dentro de un `unsafe`. Abajo, lo que vale en cualquier código. Los dos umbrales son
 * los dos invariantes, y llevan escrito lo que piden.
 *
 * En `bool` y en `NonNull` los dos piden lo mismo, así que un umbral va pegado al otro y no hay rellano entre ellos.
 *
 * Los valores salen de rustc 1.98: los tres bytes de «€», el `NonNull::<i32>::dangling()`, que es 0x4, y un vector de tres
 * números. `__` es un byte sin escribir, como lo pone Miri.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Impreso, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Tipo = 'bool' | 'referencia' | 'str' | 'nonnull' | 'vec';

export interface Estado {
  /** El umbral que se mira y, de los valores, el que lo explica. */
  readonly mira?: { readonly tipo: Tipo; readonly valor: 'nunca' | 'momento' | 'siempre' };
}

export const REPOSO: Estado = {};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'de-menos-a-mas': [
    { mira: { tipo: 'bool', valor: 'nunca' } },
    { mira: { tipo: 'bool', valor: 'siempre' } },
    { mira: { tipo: 'str', valor: 'momento' } },
    { mira: { tipo: 'str', valor: 'siempre' } },
    { mira: { tipo: 'vec', valor: 'momento' } },
    { mira: { tipo: 'vec', valor: 'siempre' } },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

interface Columna {
  readonly tipo: Tipo;
  readonly nombre: string;
  readonly valido: string;
  readonly seguro: string;
  readonly nunca: readonly string[];
  /** No está si los dos invariantes piden lo mismo. */
  readonly momento?: readonly string[];
  readonly siempre: readonly string[];
}

const COLUMNAS: readonly Columna[] = [
  { tipo: 'bool', nombre: 'bool', valido: '0 o 1', seguro: 'nada más', nunca: ['2'], siempre: ['1'] },
  {
    tipo: 'referencia',
    nombre: '&T',
    valido: 'no nula',
    seguro: 'T seguro',
    nunca: ['0x0'],
    momento: ['&'],
    siempre: ['&'],
  },
  {
    tipo: 'str',
    nombre: 'str',
    valido: 'escritos',
    seguro: 'UTF-8',
    nunca: ['e2 __'],
    momento: ['e2 82'],
    siempre: ['e2 82 ac', '€'],
  },
  {
    tipo: 'nonnull',
    nombre: 'NonNull',
    valido: 'no nulo',
    seguro: 'nada más',
    nunca: ['0x0'],
    siempre: ['0x4'],
  },
  {
    tipo: 'vec',
    nombre: 'Vec',
    valido: 'no nulo',
    seguro: 'len ≤ cap',
    nunca: ['ptr 0x0'],
    momento: ['len 5', 'cap 3'],
    siempre: ['len 3', 'cap 3'],
  },
];

const ANCHO = 5.4;
const ROTULOS = 5.6;
const IZQUIERDA = -(ROTULOS + COLUMNAS.length * ANCHO) / 2;
const DERECHA = -IZQUIERDA;
const xDe = (i: number): number => IZQUIERDA + ROTULOS + (i + 0.5) * ANCHO;

/** Lo que se levanta cada rellano, y hasta dónde llega hacia quien mira. */
const ALTO = { nunca: 2.6, momento: 1.4, siempre: 0.4 } as const;
const FONDO = -8.1;
const HASTA = { nunca: -1.3, momento: 3.9, siempre: 7.6 } as const;
/** El centro de cada fila: los nombres, los valores de cada rellano y los umbrales, en el borde de su escalón. */
const Z = { nombres: -7, nunca: -4.6, validez: -2.2, momento: 0.7, seguridad: 3, siempre: 5.8 } as const;
const UMBRAL = { alto: 0.7, fondo: 1.8 } as const;

const TAMANO = { nunca: 2, momento: 2.9, siempre: 2.9 } as const;

/** Un rellano: una caja que llega de un sitio a otro. */
const suelo = (
  id: string,
  pieza: string,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  alto: number,
  tono: number,
): Solido => caja(id, pieza, [(x0 + x1) / 2, 0, (z0 + z1) / 2], [x1 - x0, alto, z1 - z0], 'carton', { tono });

const rotulo = (
  id: string,
  pieza: string,
  dice: string,
  [y, z]: readonly [number, number],
  fondo: number,
): Solido =>
  caja(id, pieza, [IZQUIERDA + ROTULOS / 2, y, z], [ROTULOS - 0.5, 0.2, fondo], 'laca', {
    impresos: [letra(dice, 0.92, [-0.12, 0], { letra: 'interfaz', tinta: 'claro' })],
  });

const renglones = (textos: readonly string[], cuerpo: number): readonly Impreso[] =>
  textos.map((texto, i) => letra(texto, cuerpo, [0, (i - (textos.length - 1) / 2) * 1.25 * cuerpo]));

function escalera(): readonly Solido[] {
  const conRellano = COLUMNAS.flatMap(({ momento, tipo }, i) =>
    momento === undefined
      ? []
      : [
          suelo(
            `rellano-${tipo}`,
            `seguridad-${tipo}`,
            [xDe(i) - ANCHO / 2, xDe(i) + ANCHO / 2],
            [HASTA.nunca, HASTA.momento],
            ALTO.momento,
            -0.06,
          ),
        ],
  );
  return [
    suelo('rellano-nunca', 'validez', [IZQUIERDA, DERECHA], [FONDO, HASTA.nunca], ALTO.nunca, -0.12),
    suelo(
      'rellano-siempre',
      'seguridad',
      [IZQUIERDA, DERECHA],
      [HASTA.nunca, HASTA.siempre],
      ALTO.siempre,
      0,
    ),
    suelo(
      'rellano-momento',
      'seguridad',
      [IZQUIERDA, IZQUIERDA + ROTULOS],
      [HASTA.nunca, HASTA.momento],
      ALTO.momento,
      -0.06,
    ),
    ...conRellano,
    rotulo('rotulo-nunca', 'validez', 'nunca', [ALTO.nunca, Z.nunca], TAMANO.nunca),
    rotulo('rotulo-momento', 'seguridad', 'un momento', [ALTO.momento, Z.momento], TAMANO.momento),
    rotulo('rotulo-siempre', 'seguridad', 'siempre', [ALTO.siempre, Z.siempre], TAMANO.siempre),
  ];
}

/** Lo de un tipo: su nombre, los dos umbrales y los valores que hay en cada rellano. */
function columna(suya: Columna, i: number, { mira }: Estado): readonly Solido[] {
  const { tipo, nombre, valido, seguro, nunca, momento, siempre } = suya;
  const x = xDe(i);
  const [deValidez, deSeguridad] = [`validez-${tipo}`, `seguridad-${tipo}`];
  const cual = mira?.tipo === tipo ? mira.valor : undefined;
  const luz = (esta: boolean): number => (esta ? 1 : 0);
  const valor = (
    id: 'nunca' | 'momento' | 'siempre',
    pieza: string,
    textos: readonly string[],
    adelanta: number,
  ): Solido =>
    caja(
      `${tipo}-${id}`,
      pieza,
      [x, ALTO[id], Z[id] + (cual === id ? adelanta : 0)],
      [ANCHO - 0.7, 0.6, TAMANO[id]],
      'papel',
      {
        impresos: renglones(textos, 1.02),
        luz: luz(cual === id),
        aparte: [0, id === 'nunca' ? 0.45 : 1.4, 0],
        turno: 0.4,
      },
    );
  // Sin rellano entre ellos, el segundo umbral arranca del suelo y queda pegado al primero.
  const conRellano = momento !== undefined;
  return [
    caja(`${tipo}-nombre`, deValidez, [x, ALTO.nunca, Z.nombres], [ANCHO - 0.35, 0.3, 1.8], 'cobre', {
      impresos: [letra(nombre, 1.08)],
      aparte: [0, 0.45, 0],
      turno: 0.4,
    }),
    caja(
      `${tipo}-umbral-validez`,
      deValidez,
      [x, ALTO.nunca, Z.validez],
      [ANCHO - 0.12, UMBRAL.alto, UMBRAL.fondo],
      'resina',
      {
        impresos: [letra(valido, 0.92, [0, 0], { tinta: 'claro' })],
        luz: luz(cual === 'nunca' || cual === 'momento'),
        aparte: [0, 0.9, 0],
        turno: 0.6,
      },
    ),
    caja(
      `${tipo}-umbral-seguridad`,
      deSeguridad,
      conRellano ? [x, ALTO.momento, Z.seguridad] : [x, ALTO.siempre, HASTA.nunca + UMBRAL.fondo / 2],
      [ANCHO - 0.12, conRellano ? UMBRAL.alto : ALTO.momento + UMBRAL.alto - ALTO.siempre, UMBRAL.fondo],
      'oxido',
      {
        tono: -0.65,
        impresos: [letra(seguro, 0.92)],
        luz: luz(cual === 'siempre'),
        aparte: [0, 0.9, 0],
        turno: 0.6,
      },
    ),
    valor('nunca', deValidez, nunca, 0.35),
    ...(momento === undefined ? [] : [valor('momento', deValidez, momento, 0)]),
    valor('siempre', deSeguridad, siempre, 0),
  ];
}

/** Las dos referencias llevan al texto de la columna de al lado, y valen lo que valga él. */
function hilos({ mira }: Estado): readonly Solido[] {
  const [deRef, deStr] = [xDe(1), xDe(2)];
  const hilo = (rellano: 'momento' | 'siempre', pieza: string): readonly Solido[] => {
    const y = ALTO[rellano] + 0.6;
    // Con dos renglones, la punta va al lado del segundo, que es más corto.
    const z = Z[rellano] + (rellano === 'siempre' ? 0.5 : 0);
    const de: V3 = [deRef + 0.9, y, z];
    const a: V3 = [deStr - ANCHO / 2 + 0.75, y, z];
    return flecha(
      `referencia-${rellano}-hilo`,
      pieza,
      de,
      a,
      { arco: 0.8, radio: 0.1 },
      { luz: mira?.tipo === 'referencia' ? 1 : 0.25, aparte: [0, 1.4, 0], turno: 0.4 },
    );
  };
  return [...hilo('momento', 'validez-referencia'), ...hilo('siempre', 'seguridad-referencia')];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...escalera(),
  ...COLUMNAS.flatMap((una, i) => columna(una, i, estado)),
  ...hilos(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
