/**
 * Tres filas. Al fondo, lo que se escribe; en medio, el espacio que le da el compilador, con los hilos que lo ven de pie
 * delante; y cerca, las memorias que hay de verdad, que son tres. De una fila a otra van hilos, y por ellos baja la
 * variable. La tarjeta no está a escala: los registros sí ocupan el doble que la L1, como en el chip.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe, tarjeta } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Variable = 'suelta' | 'array' | 'constante' | 'compartida';

export interface Estado {
  /** La variable que baja, y por qué fila va: lo escrito, el espacio de PTX o la memoria. */
  readonly baja: Variable | null;
  readonly fila: 0 | 1 | 2;
}

export const REPOSO: Estado = { baja: null, fila: 0 };

const alBajar = (baja: Variable): readonly Estado[] => ([0, 1, 2] as const).map((fila) => ({ baja, fila }));
export const estadoDelPaso = pasosDe<Estado>({
  'una-variable-suelta': alBajar('suelta'),
  'un-array-con-indice': alBajar('array'),
  'un-coeficiente': alBajar('constante'),
  'una-hoja-del-bloque': alBajar('compartida'),
}) satisfies EstadoDelPaso<Estado>;

const PASO = 9.6;
const xDe = (columna: number): number => (columna - 2.5) * PASO;
const Z = { codigo: -9.4, espacio: -1.8, memoria: 7.4, tarjeta: 13.8 } as const;

const CODIGO = [
  // El renglón vacío es el sitio en el que se pone la variable.
  ['suelta', ['float suma', '']],
  ['array', ['float mio[4]', '']],
  ['parametro', ['const float', '*x']],
  ['constante', ['__constant__', '']],
  ['compartida', ['__shared__', '']],
  ['de-la-gpu', ['__device__', '']],
] as const;

/** Cada espacio, quién lo ve y cuántos hilos se ponen delante: uno, los de un bloque o todos. */
const ESPACIOS = [
  ['reg', 'un hilo', [1, 1]],
  ['local', 'un hilo', [1, 1]],
  ['param', 'todos', [10, 2]],
  ['const', 'todos', [10, 2]],
  ['shared', 'un bloque', [6, 1]],
  ['global', 'todos', [10, 2]],
] as const;

const MEMORIAS = {
  fichero: { x: xDe(0), z: Z.memoria, mide: [10.4, 1.2, 4.8] },
  l1: { x: xDe(4), z: Z.memoria, mide: [5.2, 1.2, 4.8] },
  tarjeta: { x: 0, z: Z.tarjeta, mide: [57, 0.8, 4.2] },
} as const satisfies Readonly<Record<string, { x: number; z: number; mide: V3 }>>;

/** De qué espacio es cada variable y en qué memoria acaba. */
const CAMINOS = {
  suelta: { columna: 0, espacio: 0, memoria: 'fichero' },
  array: { columna: 1, espacio: 1, memoria: 'tarjeta' },
  constante: { columna: 3, espacio: 3, memoria: 'tarjeta' },
  compartida: { columna: 4, espacio: 4, memoria: 'l1' },
} as const satisfies Readonly<
  Record<Variable, { columna: number; espacio: number; memoria: keyof typeof MEMORIAS }>
>;

const enciende = ({ baja, fila }: Estado, cual: 0 | 1 | 2, pieza: string): number => {
  if (baja === null || cual !== fila) return 0;
  const { espacio, memoria } = CAMINOS[baja];
  const suya = [baja, ESPACIOS[espacio][0], memoria][cual];
  return suya === pieza ? 1 : 0;
};

const codigo = (estado: Estado): readonly Solido[] =>
  CODIGO.map(([pieza, renglones], i) =>
    tarjeta(
      `codigo/${pieza}`,
      pieza,
      [xDe(i), 0, Z.codigo],
      { renglones, cuerpo: 1.05, ancho: 9, fondo: 3.4 },
      { luz: enciende(estado, 0, pieza) },
    ),
  );

/** Un hilo, de pie. Cuando son muchos van en filas. */
function losQueLaVen(pieza: string, x: number, [columnas, filas]: readonly [number, number]): Solido {
  const [pasoX, pasoZ] = [0.66, 0.75];
  return {
    id: `espacio/${pieza}/hilos`,
    pieza,
    forma: 'cilindro',
    en: [x - ((columnas - 1) * pasoX) / 2, 0, Z.espacio + 3.2],
    mide: [0.42, 0.95, 0.42],
    material: 'oro',
    copias: { cuantas: [columnas, 1, filas], paso: [pasoX, 1, pasoZ] },
  };
}

const espacios = (estado: Estado): readonly Solido[] =>
  ESPACIOS.flatMap(([pieza, quien, cuantos], i): readonly Solido[] => [
    tarjeta(
      `espacio/${pieza}`,
      pieza,
      [xDe(i), 0, Z.espacio],
      { renglones: [`.${pieza}`, quien, ''], cuerpo: 1.15, ancho: 7.6 },
      { luz: enciende(estado, 1, pieza), tono: -0.12 },
    ),
    losQueLaVen(pieza, xDe(i), cuantos),
  ]);

const memoria = (
  pieza: keyof typeof MEMORIAS,
  estado: Estado,
  material: Material,
  impresos: Mas['impresos'],
): Solido => {
  const { x, z, mide } = MEMORIAS[pieza];
  return caja(pieza, pieza, [x, 0, z], mide, material, {
    luz: enciende(estado, 2, pieza),
    impresos: impresos ?? [],
  });
};

const memorias = (estado: Estado): readonly Solido[] => {
  const claro = { letra: 'interfaz', tinta: 'claro' } as const;
  return [
    memoria('fichero', estado, 'laca', [
      letra('registros', 1.2, [0, -1.4], claro),
      letra('256 KB', 1.2, [0, 0], claro),
    ]),
    memoria('l1', estado, 'laca', [letra('L1', 1.2, [0, -1.4], claro), letra('128 KB', 1.1, [0, 0], claro)]),
    memoria('tarjeta', estado, 'resina', [
      letra('memoria de la tarjeta · 8 GB', 2.2, [0, 0.75], { letra: 'interfaz', tinta: 'claro' }),
    ]),
  ];
};

/** Los hilos entre filas. Los que lleva la variable que baja se encienden al pasar por ellos. */
function hilos(estado: Estado): readonly Solido[] {
  const { baja, fila } = estado;
  const camino = baja === null ? null : CAMINOS[baja];
  const [delCodigo, delEspacio, alEspacio] = [Z.codigo + 1.6, Z.espacio + 2.5, Z.espacio - 2.3];
  const traduce = (columna: number, espacio: number, segunda = false): readonly Solido[] => {
    const [pieza] = CODIGO[columna] ?? [];
    const suyo = camino?.columna === columna && camino.espacio === espacio && fila > 0;
    return flecha(
      `traduce/${String(columna)}-${String(espacio)}`,
      pieza ?? null,
      [xDe(columna) + (segunda ? (espacio > columna ? 2 : -2) : 0), 0.2, delCodigo],
      [xDe(espacio) + (segunda ? (espacio > columna ? -2 : 2) : 0), 0.4, alEspacio],
      { arco: segunda ? 0.7 : 0.3, radio: segunda ? 0.09 : 0.14, material: segunda ? 'aluminio' : 'cobre' },
      { luz: suyo ? 1 : 0 },
    );
  };
  const guarda = (espacio: number, cual: keyof typeof MEMORIAS): readonly Solido[] => {
    const [pieza] = ESPACIOS[espacio] ?? [];
    const { x, z, mide } = MEMORIAS[cual];
    const suyo = camino?.espacio === espacio && fila > 1;
    // Sale por un lado de los hilos que lo ven, para no pasar por encima.
    return flecha(
      `guarda/${String(espacio)}`,
      pieza ?? null,
      [xDe(espacio) + 3.4, 0.2, delEspacio - 0.4],
      [cual === 'tarjeta' ? xDe(espacio) + 3.4 : x + mide[0] / 2 - 1.2, mide[1], z - mide[2] / 2 + 0.4],
      { arco: 0.5, radio: 0.14 },
      { luz: suyo ? 1 : 0 },
    );
  };
  return [
    ...[0, 1, 2, 3, 4, 5].flatMap((i) => traduce(i, i)),
    // Un array con todos los índices sabidos va a registros, y lo que hay donde apunta un parámetro es memoria global.
    ...traduce(1, 0, true),
    ...traduce(2, 5, true),
    ...guarda(0, 'fichero'),
    ...guarda(1, 'tarjeta'),
    ...guarda(3, 'tarjeta'),
    ...guarda(4, 'l1'),
    ...guarda(5, 'tarjeta'),
  ];
}

/** La variable, que va bajando. En la memoria ocupa lo que ocupa: 32 registros por warp, cuatro elementos o un trozo. */
function laVariable({ baja, fila }: Estado): readonly Solido[] {
  if (baja === null) return [];
  const { columna, espacio, memoria: cual } = CAMINOS[baja];
  const { x, z, mide } = MEMORIAS[cual];
  const pieza = [baja, ESPACIOS[espacio][0], cual][fila] ?? baja;
  const cuantas = baja === 'array' ? 4 : 1;
  const sitios: readonly V3[] = [
    [xDe(columna), 0.4, Z.codigo + 1.12],
    [xDe(espacio), 0.4, Z.espacio + 1.5],
    [cual === 'tarjeta' ? xDe(espacio) + 3.4 : x, mide[1], z + (cual === 'tarjeta' ? -1.2 : 1.45)],
  ];
  const [sx, sy, sz] = sitios[fila] ?? [0, 0, 0];
  // En los registros hay una por carril.
  if (baja === 'suelta' && fila === 2)
    return [
      {
        ...caja('variable', pieza, [x - 15.5 * 0.28, sy, sz], [0.2, 0.5, 0.8], 'papel', { luz: 1 }),
        copias: { cuantas: [32, 1, 1], paso: [0.28, 1, 1] },
      },
    ];
  return Array.from({ length: cuantas }, (_, i) =>
    caja(
      `variable/${String(i)}`,
      pieza,
      [sx + (i - (cuantas - 1) / 2) * 0.85, sy, sz],
      [baja === 'compartida' ? 2.2 : 0.75, 0.55, 0.75],
      'papel',
      { luz: 1 },
    ),
  );
}

const solidosDe = (estado: Estado): readonly Solido[] => [
  ...codigo(estado),
  ...espacios(estado),
  ...memorias(estado),
  ...hilos(estado),
  ...laVariable(estado),
];

const MIRAR = { grados: -8, altura: 50 } as const;
/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const { pose: POSE } = conCamara(solidosDe(REPOSO), MIRAR);

export function montaje(estado: Estado): Montaje {
  return { ...conCamara(solidosDe(estado), MIRAR), pose: POSE };
}
