/**
 * Dos peines que se cruzan. El de cobre es el de lo que designa algo, y el de aluminio, el de lo que se puede
 * aprovechar. En la columna de en medio hay púas de los dos, y ahí está el xvalue. Delante, una línea de código y el
 * hueco en el que aparece un objeto cuando un 42 necesita un sitio.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly mira?: string;
  /** Las preguntas que ya se han contestado. */
  readonly preguntas: 0 | 1 | 2;
  /** Cómo va el 42: suelto, con una referencia que pide un objeto, recién hecho o con un nombre. */
  readonly objeto: 'nadie-lo-pide' | 'se-pide' | 'recien-hecho' | 'con-nombre';
}

const CONTESTADAS = { preguntas: 2, objeto: 'nadie-lo-pide' } as const;
export const REPOSO: Estado = { preguntas: 2, objeto: 'con-nombre' };
export const estadoDelPaso = pasosDe<Estado>({
  'dos-preguntas': [
    { mira: 'expresion', preguntas: 0, objeto: 'nadie-lo-pide' },
    { mira: 'glvalue', preguntas: 1, objeto: 'nadie-lo-pide' },
    { mira: 'rvalue', ...CONTESTADAS },
    { mira: 'lvalue', ...CONTESTADAS },
    { mira: 'xvalue', ...CONTESTADAS },
    { mira: 'prvalue', ...CONTESTADAS },
  ],
  'del-42-al-objeto': [
    { mira: 'prvalue/literal', ...CONTESTADAS },
    { mira: 'referencia', preguntas: 2, objeto: 'se-pide' },
    { mira: 'objeto', preguntas: 2, objeto: 'recien-hecho' },
    { mira: 'lvalue/nombre', preguntas: 2, objeto: 'con-nombre' },
  ],
}) satisfies EstadoDelPaso<Estado>;

const CUERPO = 1.2;
const SUELO = 0.4;
const COLUMNA = 12.6;
/** El canto de un peine. Los dos van a la misma altura, porque se cruzan. */
const PEINE = 0.6;
const ENCIMA = SUELO + PEINE;
/** De dónde a dónde van las púas, de detrás adelante. */
const [DESDE, HASTA] = [-6.4, 7.4];
const PUAS = 10;
const PUA = (HASTA - DESDE) / PUAS;
const LETREROS = -9;
const NOMBRES = -4.3;
/** Las tres filas de ejemplos. La última es la que cae más cerca del objeto. */
const FILAS = [-1.2, 2, 5.2] as const;
const DELANTE = 10.9;

const GRUPOS = [
  {
    id: 'lvalue',
    x: -COLUMNA,
    fichas: [
      ['cadena', '"abc"'],
      ['resultado', '++i   *p'],
      ['nombre', 'i     r'],
    ],
  },
  {
    id: 'xvalue',
    x: 0,
    fichas: [
      ['permiso', 'std::move(i)'],
      ['miembro', 'S{}.m'],
    ],
  },
  {
    id: 'prvalue',
    x: COLUMNA,
    fichas: [
      ['calculado', 'i + 1   i++'],
      ['literal', '42  nullptr'],
    ],
  },
] as const;

/** Al despiezar, el peine de aluminio sube con sus púas y deja a la vista los huecos del otro. */
const DEL_DE_ARRIBA: Mas = { aparte: [0, 2.4, 0], turno: 0.3 };

function peines({ mira, preguntas }: Estado): readonly Solido[] {
  const luz = (id: string): number => (mira === id ? 1 : 0);
  const peine = (
    id: 'glvalue' | 'rvalue',
    lado: -1 | 1,
    { que, sabido, mas }: { readonly que: string; readonly sabido: boolean; readonly mas: Mas },
  ): readonly Solido[] => {
    const material = id === 'glvalue' ? 'cobre' : 'aluminio';
    const suya = { ...mas, luz: luz(id) * 0.55 };
    const lomo = HASTA - (LETREROS - 2.5);
    return [
      caja(
        `peine-${id}`,
        id,
        [lado * COLUMNA, SUELO, HASTA - lomo / 2],
        [COLUMNA, PEINE, lomo],
        material,
        suya,
      ),
      ...Array.from({ length: PUAS }, (_, i) => i)
        .filter((i) => (i % 2 === 0) === (id === 'glvalue'))
        .map((i) =>
          caja(
            `pua-${id}-${String(i)}`,
            id,
            [0, SUELO, DESDE + (i + 0.5) * PUA],
            [COLUMNA, PEINE, PUA - 0.12],
            material,
            suya,
          ),
        ),
      tarjeta(
        `letrero-${id}`,
        id,
        [lado * COLUMNA, ENCIMA, LETREROS],
        {
          renglones: sabido ? [id, que] : ['…'],
          cuerpo: 1.45,
          ancho: 12.2,
          fondo: 4.4,
          material: 'resina',
          letra: 'interfaz',
        },
        { ...mas, luz: luz(id) },
      ),
    ];
  };
  return [
    ...peine('glvalue', -1, { que: 'designa algo', sabido: preguntas > 0, mas: {} }),
    ...peine('rvalue', 1, { que: 'se aprovecha', sabido: preguntas > 1, mas: DEL_DE_ARRIBA }),
  ];
}

function grupos({ mira }: Estado): readonly Solido[] {
  return GRUPOS.flatMap(({ id, x, fichas }) => {
    const mas: Mas = id === 'lvalue' ? {} : DEL_DE_ARRIBA;
    const entero = mira === id;
    return [
      tarjeta(
        `nombre-${id}`,
        id,
        [x, ENCIMA, NOMBRES],
        { renglones: [id], cuerpo: 1.5, ancho: 9.6, fondo: 2.6, material: 'carton', letra: 'interfaz' },
        { ...mas, luz: entero ? 1 : 0 },
      ),
      ...fichas.map(([cual, texto], i) =>
        tarjeta(
          `${id}-${cual}`,
          `${id}/${cual}`,
          [x, ENCIMA, FILAS[i] ?? 0],
          { renglones: [texto], cuerpo: CUERPO, ancho: 9.6, fondo: 2.8 },
          { ...mas, luz: mira === `${id}/${cual}` ? 1 : entero ? 0.35 : 0 },
        ),
      ),
    ];
  });
}

/** Dónde está el hueco del objeto y dónde la línea de código. */
const [OBJETO, CODIGO] = [-6.5, 4.6];

/** La línea que pide un objeto, y el hueco en el que se hace. */
function abajo({ mira, objeto }: Estado): readonly Solido[] {
  const pedido = objeto !== 'nadie-lo-pide';
  const hecho = objeto === 'recien-hecho' || objeto === 'con-nombre';
  const enX = OBJETO;
  const [ancho, hondo, canto] = [7.8, 4, 0.5];
  const borde = (id: string, x: number, z: number, mide: readonly [number, number]): Solido =>
    caja(id, 'objeto', [enX + x, SUELO, DELANTE + z], [mide[0], 0.7, mide[1]], 'carton', { tono: -0.25 });
  return [
    caja('bandeja-del-objeto', 'objeto', [enX, 0, DELANTE], [9.2, SUELO, 5.4], 'carton'),
    caja('bandeja-de-la-referencia', 'referencia', [CODIGO, 0, DELANTE], [12.6, SUELO, 5.4], 'carton'),
    borde('hueco-detras', 0, -hondo / 2, [ancho + canto, canto]),
    borde('hueco-delante', 0, hondo / 2, [ancho + canto, canto]),
    borde('hueco-izquierda', -ancho / 2, 0, [canto, hondo - canto]),
    borde('hueco-derecha', ancho / 2, 0, [canto, hondo - canto]),
    ...(pedido
      ? [
          tarjeta(
            'codigo',
            'referencia',
            [CODIGO, SUELO, DELANTE],
            { renglones: ['int&& r = 42;'], cuerpo: CUERPO, ancho: 11.4, fondo: 3.4 },
            { luz: mira === 'referencia' ? 1 : 0 },
          ),
        ]
      : []),
    ...(hecho
      ? [
          caja('objeto', 'objeto', [enX, SUELO, DELANTE], [6.6, 1.9, 3], 'dato', {
            luz: mira === 'objeto' || mira === 'lvalue/nombre' ? 1 : 0.2,
            impresos: [letra(objeto === 'con-nombre' ? 'r   42' : '42', 1.4)],
            aparte: [0, 1.4, 0],
            turno: 0.8,
          }),
        ]
      : []),
  ];
}

function solidos(estado: Estado): readonly Solido[] {
  const { mira, preguntas, objeto } = estado;
  const atras = LETREROS - 3.1;
  return [
    caja(
      'mesa',
      'expresion',
      [0, 0, (atras + HASTA + 0.6) / 2],
      [3 * COLUMNA + 1.2, SUELO, HASTA + 0.6 - atras],
      'carton',
    ),
    tarjeta(
      'expresion',
      'expresion',
      [0, SUELO, LETREROS],
      {
        renglones: ['una', 'expresión'],
        cuerpo: 1.5,
        ancho: 9.6,
        fondo: 4.2,
        grosor: 1.2,
        letra: 'interfaz',
      },
      { luz: mira === 'expresion' ? 1 : 0, aparte: [0, 1.2, 0], turno: 0.3 },
    ),
    ...peines(estado),
    ...grupos(estado),
    ...abajo(estado),
    ...flecha('va-glvalue', 'expresion', [-4.2, 1.6, LETREROS], [-7.2, ENCIMA + 0.4, LETREROS], {
      tendida: preguntas > 0,
    }),
    ...flecha(
      'va-rvalue',
      'expresion',
      [4.2, 1.6, LETREROS],
      [7.2, ENCIMA + 0.4, LETREROS],
      { tendida: preguntas > 1 },
      DEL_DE_ARRIBA,
    ),
    ...flecha('pide', 'referencia', [CODIGO - 5.4, SUELO + 0.4, DELANTE], [OBJETO + 1, SUELO, DELANTE], {
      tendida: objeto === 'se-pide',
      arco: 1.4,
    }),
    ...flecha(
      'le-da-su-valor',
      'prvalue/literal',
      [9.4, ENCIMA + 0.4, FILAS[1] + 1.2],
      [OBJETO + 3, SUELO + 1.9, DELANTE - 1.1],
      { tendida: objeto === 'recien-hecho', arco: 1.6 },
    ),
    ...flecha('lo-designa', 'xvalue', [-1.6, ENCIMA + 0.4, 3.4], [-4.4, SUELO + 1.9, DELANTE - 1.2], {
      tendida: objeto === 'recien-hecho',
      arco: 1.6,
    }),
    ...flecha(
      'se-llama',
      'lvalue/nombre',
      [-9.4, ENCIMA + 0.4, FILAS[2] + 1.2],
      [-8.4, SUELO + 1.9, DELANTE - 1.2],
      { tendida: objeto === 'con-nombre', arco: 1.6 },
    ),
  ];
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { metros, pose } = conCamara(solidos(REPOSO), { grados: -10, altura: 52 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidos(estado) });
