/**
 * El montón de `ejemplos/recoleccion-generacional/edades`. A la izquierda, lo nuevo, con los arrays de 48 bytes en el orden
 * en que se crearon. Los que ya no usa nadie están hundidos. A la derecha, un piso más arriba, la zona vieja con `quedan`, y
 * delante de cada trozo del array, su tarjeta.
 *
 * El array de 1008 bytes es siempre el mismo sólido, y lleva encima su edad. Sube a la zona vieja con 4, que es el umbral
 * que sale en ese programa. El lector recorre las tarjetas de izquierda a derecha y solo se para en la marcada.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, type Mas, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Sitio = 'eden' | 'from' | 'to' | 'vieja';

export interface Estado {
  /** Dónde está el array de 1008 bytes y cuántas recogidas ha pasado. */
  readonly nuevo: Sitio;
  readonly edad: 0 | 1 | 2 | 4;
  /** Acaba de pasar una recogida: `eden` está vacío y todo lo vivo está en `to`. */
  readonly recogido: boolean;
  /** El programa lo ha guardado en `quedan`, y lo ha apuntado en la tarjeta. */
  readonly guardado: boolean;
  readonly marcada: boolean;
  /** Por dónde va el lector de tarjetas. */
  readonly lector: 'antes' | 'despues' | 'en-la-marcada';
  readonly mira?: 'nuevo' | 'to' | 'from' | 'vieja' | 'quedan' | 'marcada' | 'limpias' | 'por-la-tarjeta';
}

export const REPOSO: Estado = {
  nuevo: 'eden',
  edad: 0,
  recogido: false,
  guardado: true,
  marcada: true,
  lector: 'antes',
};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'uno-que-dura': [
    { ...REPOSO, mira: 'nuevo' },
    { ...REPOSO, nuevo: 'to', edad: 1, recogido: true, marcada: false, mira: 'to' },
    { ...REPOSO, nuevo: 'from', edad: 2, marcada: false, mira: 'from' },
    { ...REPOSO, nuevo: 'vieja', edad: 4, marcada: false, mira: 'vieja' },
  ],
  'el-que-solo-sujeta-un-viejo': [
    { ...REPOSO, marcada: false, mira: 'quedan' },
    { ...REPOSO, mira: 'marcada' },
    { ...REPOSO, lector: 'despues', mira: 'limpias' },
    { ...REPOSO, lector: 'en-la-marcada', mira: 'por-la-tarjeta' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

const SUELO = 0.4;
/** El piso de la zona vieja. */
const PISO = 1.5;
const JOVEN = { x0: -16.2, x1: 2.9 } as const;
const VIEJA = { x0: 3.5, x1: 16.2 } as const;
const Z = { fondo: -6.6, delante: 5.4 } as const;

/** Las cuatro filas de `eden`, y las ocho columnas de arrays de 48 bytes. */
const EDEN = { x0: -15.8, x1: -4.1, z0: -4.6, z1: 5 } as const;
const PASO = { x: 1.42, z: 2.35 } as const;
const enEden = (fila: number, columna: number): readonly [x: number, z: number] => [
  EDEN.x0 + 0.95 + columna * PASO.x,
  EDEN.z0 + 1.25 + fila * PASO.z,
];
/** El array grande ocupa tres columnas de la tercera fila. */
const GRANDE = { fila: 2, columna: 3, ancho: 4.1, fondo: 1.85 } as const;

const SUPERVIVIENTES = { x0: -3.6, x1: 2.4 } as const;
const enMedio = (x0: number, x1: number): number => (x0 + x1) / 2;
const EN_FILA = { from: -2.05, to: 2.75 } as const;

const TROZOS = 7;
const TROZO = { paso: 1.62, ancho: 1.5 } as const;
/** El trozo de `quedan` en el que se ha guardado la referencia. */
const ESCRITO = 2;
const xDeTrozo = (i: number): number => enMedio(VIEJA.x0, VIEJA.x1) + (i - (TROZOS - 1) / 2) * TROZO.paso;
const Z_DE = { quedan: -1.1, tarjetas: 2.35, rotuloDeTarjetas: 4.35, promocion: -3.4 } as const;

const suelo = (
  id: string,
  pieza: string,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  [y, alto]: readonly [number, number],
  tono = 0,
): Solido =>
  caja(id, pieza, [enMedio(x0, x1), y, enMedio(z0, z1)], [x1 - x0, alto, z1 - z0], 'carton', { tono });

const rotulo = (
  id: string,
  pieza: string,
  dice: string,
  en: V3,
  ancho: number,
  { material = 'resina', codigo = false }: { readonly material?: Material; readonly codigo?: boolean } = {},
): Solido =>
  caja(id, pieza, en, [ancho, 0.25, 1.5], material, {
    impresos: [
      letra(dice, 0.98, [0, 0], {
        letra: codigo ? 'codigo' : 'interfaz',
        tinta: material === 'resina' ? 'claro' : 'tinta',
      }),
    ],
  });

function losSuelos({ mira }: Estado): readonly Solido[] {
  const hueco = (id: string, pieza: string, [x0, x1]: readonly [number, number], z: number): Solido =>
    suelo(id, pieza, [x0, x1], [z - 2.15, z + 2.15], [SUELO, 0.12], -0.3);
  return [
    suelo('joven-suelo', 'joven', [JOVEN.x0, JOVEN.x1], [Z.fondo, Z.delante], [0, SUELO]),
    rotulo('joven-rotulo', 'joven', 'zona joven', [-12.4, SUELO, -5.65], 6.8),
    suelo('eden-suelo', 'joven/eden', [EDEN.x0, EDEN.x1], [EDEN.z0, EDEN.z1], [SUELO, 0.12], -0.3),
    rotulo('eden-rotulo', 'joven/eden', 'eden', [-5.9, SUELO, -5.65], 3.4, {
      material: 'papel',
      codigo: true,
    }),
    hueco('from-suelo', 'joven/lleno', [SUPERVIVIENTES.x0, SUPERVIVIENTES.x1], EN_FILA.from - 0.4),
    rotulo('from-rotulo', 'joven/lleno', 'from', [-2.05, SUELO + 0.12, EN_FILA.from + 0.75], 2.9, {
      material: 'papel',
      codigo: true,
    }),
    hueco('to-suelo', 'joven/vacio', [SUPERVIVIENTES.x0, SUPERVIVIENTES.x1], EN_FILA.to + 0.1),
    rotulo('to-rotulo', 'joven/vacio', 'to', [-2.05, SUELO + 0.12, EN_FILA.to + 1.25], 2.9, {
      material: 'papel',
      codigo: true,
    }),
    suelo('vieja-suelo', 'vieja', [VIEJA.x0, VIEJA.x1], [Z.fondo, 0.7], [0, PISO], 0.06),
    {
      ...rotulo('vieja-rotulo', 'vieja', 'zona vieja', [7.2, PISO, -5.65], 6.6),
      luz: mira === 'vieja' ? 0.4 : 0,
    },
  ];
}

/** Los de 48 bytes. En la última fila están los que el programa todavía guarda. */
function losDeEden({ recogido }: Estado): readonly Solido[] {
  const sitios = [0, 1, 2, 3].flatMap((fila) =>
    Array.from({ length: 8 }, (_, columna) => ({ fila, columna })),
  );
  return sitios
    .filter(
      ({ fila, columna }) => fila !== GRANDE.fila || columna < GRANDE.columna || columna > GRANDE.columna + 2,
    )
    .map(({ fila, columna }) => {
      const [x, z] = enEden(fila, columna);
      const vivo = fila === 3 && columna > 5;
      const alto = recogido ? 0.03 : vivo ? 0.75 : 0.22;
      return caja(
        `eden-${String(fila)}-${String(columna)}`,
        vivo ? 'joven/eden' : 'joven/eden/muerto',
        [x, SUELO + 0.12, z],
        [1.25, alto, GRANDE.fondo],
        vivo && !recogido ? 'papel' : 'carton',
        {
          tono: vivo || recogido ? 0 : -0.12,
          // Con la medida en unos pocos basta: todos los pequeños son iguales.
          impresos: !recogido && (columna === 1 || columna === 5 || vivo) ? [letra('48', 0.92)] : [],
          aparte: vivo ? [0, 0.45, 0] : [0, 0.3, 0],
          turno: 0.3,
        },
      );
    });
}

/**
 * Los dos arrays pequeños que siguen vivos se copian una vez, y a la siguiente ya no los usa nadie. En `from` están los dos
 * de la recogida anterior, hundidos.
 */
function losDePaso({ recogido }: Estado): readonly Solido[] {
  const dos = (id: string, pieza: string, z: number, alto: number): readonly Solido[] =>
    [0, 1].map((i) =>
      caja(
        `${id}-${String(i)}`,
        pieza,
        [0.15 + i * 1.42, SUELO + 0.12, z],
        [1.25, alto, 1.7],
        alto > 0.5 ? 'papel' : 'carton',
        {
          tono: alto > 0.5 ? 0 : alto > 0.1 ? -0.12 : -0.3,
          impresos: alto > 0.1 ? [letra('48', 0.92)] : [],
        },
      ),
    );
  return [
    ...dos('de-antes', 'joven/lleno', EN_FILA.from + 0.75, recogido ? 0.03 : 0.22),
    ...dos('de-paso', 'joven/vacio', EN_FILA.to + 1.25, recogido ? 0.75 : 0.03),
  ];
}

const DONDE: Readonly<Record<Sitio, V3>> = {
  eden: [enEden(GRANDE.fila, GRANDE.columna + 1)[0], SUELO + 0.12, enEden(GRANDE.fila, 0)[1]],
  from: [-0.3, SUELO + 0.12, EN_FILA.from - 1.45],
  to: [-0.3, SUELO + 0.12, EN_FILA.to - 0.95],
  vieja: [6.2, PISO, -3.15],
};

/** El array de 1008 bytes, con su edad en una ficha. */
function elNuevo({ nuevo, edad, mira }: Estado): readonly Solido[] {
  const [x, y, z] = DONDE[nuevo];
  const luz = mira === 'quedan' || mira === 'marcada' || mira === 'limpias' || mira === undefined ? 0 : 1;
  const mas: Mas = { luz, aparte: [0, 0.5, 0], turno: 0.5 };
  return [
    caja('nuevo', 'joven/eden/nuevo', [x, y, z], [GRANDE.ancho, 0.95, GRANDE.fondo], 'papel', {
      ...mas,
      impresos: [letra('1008', 1.02, [-0.6, 0])],
    }),
    {
      id: 'nuevo-edad',
      pieza: 'joven/eden/nuevo',
      forma: 'cilindro',
      en: [x + 1.3, y + 0.95, z],
      mide: [1.3, 0.25, 1.3],
      material: 'resina',
      impresos: [letra(String(edad), 1, [0, 0], { tinta: 'claro' })],
      ...mas,
    },
  ];
}

/** El nombre de `quedan` se levanta con sus trozos, que si no lo tapan. */
const SUBE: Mas = { aparte: [0, 0.35, 0], turno: 0.3 };

/** Los trozos de `quedan` y, delante de cada uno, su tarjeta. */
function losViejos({ mira, marcada, lector }: Estado): readonly Solido[] {
  const trozos = Array.from({ length: TROZOS }, (_, i) => i);
  const xDelLector =
    lector === 'antes' ? VIEJA.x0 + 0.4 : lector === 'despues' ? VIEJA.x1 - 0.4 : xDeTrozo(ESCRITO);
  return [
    {
      ...rotulo('quedan-rotulo', 'vieja/quedan', 'quedan', [13.2, PISO, -3.55], 4.6, {
        material: 'papel',
        codigo: true,
      }),
      ...SUBE,
    },
    ...trozos.map((i) =>
      caja(
        `quedan-${String(i)}`,
        'vieja/quedan',
        [xDeTrozo(i), PISO, Z_DE.quedan],
        [TROZO.ancho, 0.7, 2.1],
        'papel',
        {
          tono: i % 2 === 0 ? 0 : -0.1,
          luz: i === ESCRITO && (mira === 'quedan' || mira === 'por-la-tarjeta') ? 1 : 0,
          ...SUBE,
        },
      ),
    ),
    suelo('tarjetas-suelo', 'tarjetas', [VIEJA.x0, VIEJA.x1], [1.1, Z.delante], [0, SUELO], -0.12),
    rotulo(
      'tarjetas-rotulo',
      'tarjetas',
      'tabla de tarjetas',
      [enMedio(VIEJA.x0, VIEJA.x1), SUELO, 4.35],
      11,
    ),
    ...trozos.map((i) => {
      const esta = i === ESCRITO && marcada;
      return caja(
        `tarjeta-${String(i)}`,
        i === ESCRITO ? 'tarjetas/marcada' : 'tarjetas/limpias',
        [xDeTrozo(i), SUELO, Z_DE.tarjetas],
        [TROZO.ancho, esta ? 0.9 : 0.2, 1.7],
        esta ? 'cobre' : 'papel',
        {
          impresos: esta ? [letra('0', 1.15)] : [],
          luz: esta ? (mira === 'marcada' ? 1 : 0) : mira === 'limpias' && i !== ESCRITO ? 0.35 : 0,
          aparte: [0, 0.7, 0],
          turno: 0.6,
        },
      );
    }),
    // Va por el borde de la bandeja, y las limpias no lo paran.
    caja('lector', 'tarjetas', [xDelLector, SUELO, 1.3], [0.7, 0.45, 0.35], 'laca', {
      luz: mira === 'limpias' ? 0.8 : 0,
    }),
  ];
}

/** Cuanto más cerca, más tendida: si no, taparía el nombre de la zona vieja. */
const ARCO: Readonly<Record<Sitio, number>> = { eden: 2.2, to: 1.6, from: 1, vieja: 0.8 };

function lasReferencias({ guardado, nuevo, mira }: Estado): readonly Solido[] {
  const [x, y, z] = DONDE[nuevo];
  const viva = mira === 'quedan' || mira === 'por-la-tarjeta';
  return flecha(
    'quedan-a-nuevo',
    'vieja/quedan',
    [xDeTrozo(ESCRITO), PISO + 0.7, Z_DE.quedan - 0.5],
    nuevo === 'vieja' ? [x - 0.4, y + 0.5, z + 0.95] : [x + 1.95, y + 0.95, z - 0.8],
    { tendida: guardado, arco: ARCO[nuevo], radio: 0.13 },
    { luz: viva ? 1 : 0.2 },
  );
}

const todo = (estado: Estado): readonly Solido[] => [
  ...losSuelos(estado),
  ...losDeEden(estado),
  ...losDePaso(estado),
  ...elNuevo(estado),
  ...losViejos(estado),
  ...lasReferencias(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -6, altura: 50 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
