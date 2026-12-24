/**
 * Tres escalones, cada uno con lo mismo dicho de otra manera. Arriba, la lambda tal como se escribe; en medio, la clase que
 * escribe el compilador, y en la mesa, los 16 bytes del objeto. Cada captura baja recta a su miembro y a sus bytes. De la
 * función no baja nada, porque en el objeto no está.
 *
 * A la derecha queda `total`, en la función que ha creado la lambda. Al llamar, el número que llega va pasando por cada
 * sitio hasta caer en él. Si esa función acaba antes, la dirección sigue ahí y en su sitio hay otra cosa.
 *
 * Con `limite` a 10, llamar con 12 deja `total` en 12. Comprobado con GCC 15.2 y Clang 21, que ponen el límite en los ocho
 * primeros bytes y la dirección en los siguientes.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  /** Cuántas de las dos capturas tiene ya el objeto. */
  readonly capturas: 0 | 1 | 2;
  /** Por dónde va el número con el que se la llama. */
  readonly numero: 'no' | 'llega' | 'entra' | 'se-compara';
  readonly total: '0' | '12' | 'acabada' | 'de-otro';
  readonly luz: readonly string[];
}

const HECHA: Estado = { capturas: 2, numero: 'no', total: '0', luz: [] };
export const REPOSO: Estado = HECHA;

export const estadoDelPaso = pasosDe<Estado>({
  crearla: [
    { ...HECHA, capturas: 0, luz: ['lambda'] },
    { ...HECHA, capturas: 1, luz: ['objeto/copia'] },
    { ...HECHA, luz: ['objeto/direccion'] },
    { ...HECHA, luz: ['objeto'] },
  ],
  llamarla: [
    { ...HECHA, numero: 'llega', luz: ['lambda/parametros'] },
    { ...HECHA, numero: 'entra', luz: ['clase/operador'] },
    { ...HECHA, numero: 'se-compara', luz: ['objeto/copia'] },
    { ...HECHA, total: '12', luz: ['fuera'] },
  ],
  'demasiado-tarde': [
    { ...HECHA, total: 'acabada', luz: ['fuera'] },
    { ...HECHA, total: 'acabada', luz: ['objeto/direccion'] },
    { ...HECHA, total: 'de-otro', luz: ['clase/operador'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

const Y = { mesa: 0.5, clase: 2.5, lambda: 4.6 } as const;
const Z = { lambda: -6.8, clase: -1.2, objeto: 4.9 } as const;
const FONDO = -9.2;
const BORDE = { lambda: -4.5, clase: 1.6, mesa: 8.7 } as const;
const IZQUIERDA = -19.5;
const DERECHA = 20.3;
const CENTRO = (IZQUIERDA + DERECHA) / 2;

/** Lo de una captura va en su columna, de arriba abajo. */
const COLUMNA = { copia: -15.4, referencia: -7.6, funcion: 8.3 } as const;
const PARAMETROS = 1.1;
const CUERPO = 12.9;
const ANCHO = 7.5;
/** Los hilos bajan por un lado de su columna, para no pasar por encima de lo que pone en la pared. */
const POR_UN_LADO = 2.2;

const enciende = ({ luz }: Estado, ...piezas: readonly string[]): number =>
  piezas.some((una) => luz.includes(una)) ? 1 : 0;

const ARRIBA: Mas = { aparte: [0, 3, -1.6], turno: 0 };
const EN_MEDIO: Mas = { aparte: [0, 1.5, -0.6], turno: 0.4 };

/** Un escalón, con lo que es escrito en la pared que da a quien mira. */
function escalon(
  pieza: string,
  [alto, desde]: readonly [number, number],
  borde: number,
  { rotulo, en, ancho }: { readonly rotulo: string; readonly en: number; readonly ancho: number },
  { tono, mas }: { readonly tono: number; readonly mas: Mas },
): readonly Solido[] {
  return [
    caja(
      pieza,
      pieza,
      [CENTRO, desde, (FONDO + borde) / 2],
      [DERECHA - IZQUIERDA, alto - desde, borde - FONDO],
      'carton',
      {
        tono,
        ...mas,
      },
    ),
    caja(`${pieza}/rotulo`, pieza, [en, (alto + desde) / 2, borde], [ancho, 0.05, 1.5], 'carton', {
      tono,
      giro: [90, 0, 0],
      impresos: [letra(rotulo, 1.2, [0, 0], { letra: 'interfaz' })],
      ...mas,
    }),
  ];
}

const ESCALONES: readonly Solido[] = [
  ...escalon(
    'lambda',
    [Y.lambda, Y.clase],
    BORDE.lambda,
    { rotulo: 'lo que escribes', en: -3.2, ancho: 9.2 },
    { tono: 0.2, mas: ARRIBA },
  ),
  ...escalon(
    'clase',
    [Y.clase, Y.mesa],
    BORDE.clase,
    { rotulo: 'lo que escribe el compilador', en: 7.4, ancho: 17 },
    { tono: -0.05, mas: EN_MEDIO },
  ),
  caja(
    'mesa',
    null,
    [CENTRO, 0, (FONDO + BORDE.mesa) / 2],
    [DERECHA - IZQUIERDA, Y.mesa, BORDE.mesa - FONDO],
    'carton',
    {
      tono: -0.45,
    },
  ),
];

interface Trozo {
  readonly id: string;
  readonly x: number;
  readonly ancho: number;
  readonly renglones: readonly string[];
  readonly cuerpo?: number;
}

function trozo(
  { id, x, ancho, renglones, cuerpo = 1.2 }: Trozo,
  [y, z]: readonly [number, number],
  fondo: number,
  luz: number,
  mas: Mas,
): Solido {
  return caja(id, id, [x, y, z], [ancho, 0.5, fondo], 'papel', {
    luz,
    tono: 0.2,
    impresos: renglones.map((texto, i) =>
      letra(texto, cuerpo, [0, (i - (renglones.length - 1) / 2) * cuerpo * 1.3]),
    ),
    ...mas,
  });
}

const escrita = (estado: Estado): readonly Solido[] => {
  const uno = (que: Trozo): Solido =>
    trozo(que, [Y.lambda, Z.lambda], 4, enciende(estado, que.id, 'lambda'), ARRIBA);
  return [
    uno({ id: 'lambda/copia', x: COLUMNA.copia, ancho: ANCHO, renglones: ['[limite,'], cuerpo: 1.4 }),
    uno({
      id: 'lambda/referencia',
      x: COLUMNA.referencia,
      ancho: ANCHO,
      renglones: ['&total]'],
      cuerpo: 1.4,
    }),
    uno({ id: 'lambda/parametros', x: PARAMETROS, ancho: 9, renglones: ['(double x)'], cuerpo: 1.4 }),
    uno({
      id: 'lambda/cuerpo',
      x: CUERPO,
      ancho: 14,
      renglones: ['{ if (x > limite)', 'total += x; }'],
      cuerpo: 1.32,
    }),
  ];
};

const generada = (estado: Estado): readonly Solido[] => {
  const uno = (que: Trozo): Solido =>
    trozo(que, [Y.clase, Z.clase], 4, enciende(estado, que.id, 'clase'), EN_MEDIO);
  return [
    uno({
      id: 'clase/miembro-copia',
      x: COLUMNA.copia,
      ancho: ANCHO,
      renglones: ['double', 'limite;'],
      cuerpo: 1.35,
    }),
    uno({
      id: 'clase/miembro-referencia',
      x: COLUMNA.referencia,
      ancho: ANCHO,
      renglones: ['double&', 'total;'],
      cuerpo: 1.35,
    }),
    uno({
      id: 'clase/operador',
      x: COLUMNA.funcion,
      ancho: 23.3,
      renglones: ['operator()(double x) const'],
      cuerpo: 1.3,
    }),
  ];
};

/** De dónde sale cada cosa: de una captura, un miembro, y de un miembro, ocho bytes. */
const bajadas = (estado: Estado): readonly Solido[] => {
  const baja = (
    id: string,
    x: number,
    piso: 'lambda' | 'clase',
    ...piezas: readonly string[]
  ): readonly Solido[] => {
    const [de, a]: readonly [V3, V3] =
      piso === 'lambda'
        ? [
            [x, Y.lambda + 0.5, Z.lambda + 1.8],
            [x, Y.clase + 0.5, Z.clase - 1.8],
          ]
        : [
            [x, Y.clase + 0.5, Z.clase + 1.8],
            [x, Y.mesa + 1.3, Z.objeto - 1.85],
          ];
    return flecha(
      id,
      piezas[0] ?? null,
      de,
      a,
      { arco: 0.7 },
      {
        luz: enciende(estado, ...piezas),
        ...(piso === 'lambda' ? ARRIBA : EN_MEDIO),
      },
    );
  };
  return [
    ...baja('baja/copia', COLUMNA.copia - POR_UN_LADO, 'lambda', 'lambda/copia'),
    ...baja('baja/referencia', COLUMNA.referencia - POR_UN_LADO, 'lambda', 'lambda/referencia'),
    ...baja('baja/parametros', PARAMETROS + POR_UN_LADO, 'lambda', 'lambda/parametros'),
    ...baja('baja/cuerpo', CUERPO, 'lambda', 'lambda/cuerpo'),
    ...(estado.capturas > 0
      ? baja('ocupa/copia', COLUMNA.copia - POR_UN_LADO, 'clase', 'clase/miembro-copia', 'objeto/copia')
      : []),
    ...(estado.capturas > 1
      ? baja(
          'ocupa/referencia',
          COLUMNA.referencia - POR_UN_LADO,
          'clase',
          'clase/miembro-referencia',
          'objeto/direccion',
        )
      : []),
  ];
};

const DIRECCION = '…e40';
const ALTO = 1.3;

function memoria(estado: Estado): readonly Solido[] {
  const { capturas, total } = estado;
  const entero = enciende(estado, 'objeto');
  const ocho = (id: string, x: number, valor: string | null, donde: string): readonly Solido[] => [
    caja(
      id,
      id,
      [x, Y.mesa + 0.3, Z.objeto - 0.9],
      [ANCHO, valor === null ? 0.1 : ALTO - 0.3, 2.2],
      valor === null ? 'carton' : 'laca',
      {
        luz: Math.max(entero, enciende(estado, id)),
        tono: valor === null ? -0.7 : 0,
        impresos: valor === null ? [] : [letra(valor, 1.6)],
      },
    ),
    caja(`${id}/pie`, id, [x, Y.mesa + 0.3, Z.objeto + 0.95], [ANCHO, 0.06, 1.35], 'papel', {
      impresos: [letra(donde, 1.25, [0, 0], { letra: 'interfaz' })],
    }),
  ];
  const vivo = total === '0' || total === '12';
  const luz = enciende(estado, 'fuera');
  return [
    caja(
      'objeto',
      'objeto',
      [(COLUMNA.copia + COLUMNA.referencia) / 2, Y.mesa, Z.objeto + 0.6],
      [16, 0.3, 5.9],
      'carton',
      {
        tono: 0.1,
        luz: entero,
        impresos: [letra('el objeto, 16 bytes', 1.35, [0, 2.05], { letra: 'interfaz' })],
      },
    ),
    ...ocho('objeto/copia', COLUMNA.copia, capturas > 0 ? '10' : null, 'del 0 al 7'),
    ...ocho('objeto/direccion', COLUMNA.referencia, capturas > 1 ? DIRECCION : null, 'del 8 al 15'),
    caja(
      'fuera/bandeja',
      'fuera',
      [COLUMNA.funcion + 2, Y.mesa, Z.objeto + 0.6],
      [17.4, 0.3, 5.9],
      'carton',
      {
        tono: vivo ? 0.1 : -0.7,
        luz: vivo ? 0 : luz * 0.5,
        impresos: [
          letra(vivo ? 'la función que la crea' : 'una función que ha acabado', 1.35, [0, 2.05], {
            letra: 'interfaz',
          }),
        ],
      },
    ),
    ...(total === 'acabada'
      ? []
      : [
          caja(
            'fuera/total',
            'fuera',
            [COLUMNA.funcion + 2, Y.mesa + 0.3, Z.objeto - 0.9],
            [9, ALTO - 0.3, 2.2],
            total === 'de-otro' ? 'oxido' : 'laca',
            {
              luz,
              impresos: [
                total === 'de-otro'
                  ? letra('otra cosa', 1.5, [0, 0], { letra: 'interfaz' })
                  : letra(total, 1.6),
              ],
            },
          ),
        ]),
    ...(vivo
      ? [
          caja(
            'fuera/pie',
            'fuera',
            [COLUMNA.funcion + 2, Y.mesa + 0.3, Z.objeto + 0.95],
            [9, 0.06, 1.35],
            'papel',
            {
              impresos: [letra('total', 1.25)],
            },
          ),
        ]
      : []),
    ...(capturas > 1
      ? flecha(
          'donde-esta-total',
          'objeto/direccion',
          [COLUMNA.referencia + ANCHO / 2 - 0.5, Y.mesa + ALTO, Z.objeto - 0.9],
          [COLUMNA.funcion + 2 - 4.3, Y.mesa + (total === 'acabada' ? 0.3 : ALTO), Z.objeto - 0.9],
          { arco: 0.4, radio: 0.12 },
          { luz: enciende(estado, 'objeto/direccion') },
        )
      : []),
  ];
}

/** El número con el que se llama, que va de los parámetros a la función y de ahí al límite. */
const EL_NUMERO: Readonly<Record<Exclude<Estado['numero'], 'no'>, V3>> = {
  llega: [PARAMETROS, Y.lambda + 1.9, Z.lambda - 2.2],
  entra: [COLUMNA.funcion + 8.7, Y.clase + 1.5, Z.clase - 1.9],
  'se-compara': [COLUMNA.copia + 3.4, Y.mesa + 2.1, Z.objeto - 2.4],
};

const numero = ({ numero: donde }: Estado): readonly Solido[] =>
  donde === 'no'
    ? []
    : [
        caja(
          'numero',
          donde === 'llega' ? 'lambda/parametros' : donde === 'entra' ? 'clase/operador' : 'objeto/copia',
          EL_NUMERO[donde],
          [3.2, 0.7, 2],
          'oro',
          { luz: 1, impresos: [letra('12', 1.45)] },
        ),
      ];

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...ESCALONES,
  ...escrita(estado),
  ...generada(estado),
  ...bajadas(estado),
  ...memoria(estado),
  ...numero(estado),
];

const { metros, pose } = conCamara(solidosDe(REPOSO), { grados: -8, altura: 45 });

export const montaje = (estado: Estado): Montaje => ({ metros, pose, solidos: solidosDe(estado) });
