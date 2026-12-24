/**
 * La maqueta de un edificio. Abajo, aquello de lo que hay que fiarse: el comprobador de préstamos, el solucionador y Coq,
 * con Iris construido encima. Cada herramienta es una losa, y sus pilares bajan hasta lo que necesita. Prusti tiene dos en
 * un cimiento y dos en otro, y DimSum llega a Coq sin pasar por Iris. El muro del fondo dice qué programas admite cada una.
 *
 * En el recorrido, encima de la losa crece lo que pone quien la usa. Las hojas dan el orden de los pasos, no una medida.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { caja, conCamara, flecha, letra, pasosDe } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

type Herramienta = 'prusti' | 'aeneas' | 'oxide' | 'rustbelt' | 'refinedrust' | 'refinedc' | 'dimsum';
type Cimiento = 'prestamos' | 'solucionador' | 'coq' | 'iris';

export interface Estado {
  readonly mira?: Herramienta | 'prestamos';
}

export const REPOSO: Estado = {};

const PASOS: Readonly<Record<string, readonly Estado[]>> = {
  'del-que-programa-al-que-demuestra': [
    { mira: 'prestamos' },
    { mira: 'prusti' },
    { mira: 'aeneas' },
    { mira: 'refinedrust' },
    { mira: 'rustbelt' },
  ],
};
export const estadoDelPaso = pasosDe(PASOS) satisfies EstadoDelPaso<Estado>;

/** Las columnas del edificio, de izquierda a derecha. */
const COLUMNA = {
  a: [-15.6, -10.4],
  b: [-10, -3.4],
  c: [-3, 5],
  d: [5.4, 10.6],
  e: [11, 15.6],
} as const;
type NombreDeColumna = keyof typeof COLUMNA;
/** El fondo del edificio, la cara de delante de Iris y la de los cimientos. */
const Z = { fondo: -8.4, muro: -6.5, iris: 2.9, delante: 4.8 } as const;
const PISO = { cimiento: 1, iris: 2.2 } as const;
/** Las dos filas de losas. La de detrás está más alta, para que se vean las dos. */
const FILA = { detras: { z: -4.6, alto: 5.2 }, delante: { z: -0.6, alto: 3.9 } } as const;
const LOSA = { grosor: 0.5, fondo: 2.8 } as const;
/** Al despiezar se levanta entera, y debajo de sus pilares queda a la vista en qué se apoyaba. */
const SUBE = { aparte: [0, 1.1, 0] as V3, turno: 0.5 } as const;

const anchoDe = ([x0, x1]: readonly [number, number]): number => x1 - x0;
const centroDe = ([x0, x1]: readonly [number, number]): number => (x0 + x1) / 2;

interface Losa {
  readonly id: Herramienta;
  readonly nombre: string;
  readonly columna: NombreDeColumna;
  readonly fila: keyof typeof FILA;
  readonly material: Material;
  /** Sobre qué apoyan los pilares de atrás y los de delante. */
  readonly apoya: readonly [detras: Cimiento, delante: Cimiento];
  /** Lo que hay que poner para usarla, por orden. Solo lo llevan las del recorrido. */
  readonly hojas: number;
}

const LOSAS: readonly Losa[] = [
  {
    id: 'oxide',
    nombre: 'Oxide',
    columna: 'a',
    fila: 'detras',
    material: 'papel',
    apoya: ['prestamos', 'prestamos'],
    hojas: 0,
  },
  {
    id: 'aeneas',
    nombre: 'Aeneas',
    columna: 'a',
    fila: 'delante',
    material: 'papel',
    apoya: ['prestamos', 'prestamos'],
    hojas: 2,
  },
  {
    id: 'prusti',
    nombre: 'Prusti',
    columna: 'b',
    fila: 'delante',
    material: 'papel',
    apoya: ['prestamos', 'solucionador'],
    hojas: 1,
  },
  {
    id: 'rustbelt',
    nombre: 'RustBelt',
    columna: 'c',
    fila: 'detras',
    material: 'cobre',
    apoya: ['iris', 'iris'],
    hojas: 4,
  },
  {
    id: 'refinedrust',
    nombre: 'RefinedRust',
    columna: 'c',
    fila: 'delante',
    material: 'cobre',
    apoya: ['iris', 'iris'],
    hojas: 3,
  },
  {
    id: 'refinedc',
    nombre: 'RefinedC',
    columna: 'd',
    fila: 'detras',
    material: 'aluminio',
    apoya: ['iris', 'iris'],
    hojas: 0,
  },
  {
    id: 'dimsum',
    nombre: 'DimSum',
    columna: 'e',
    fila: 'detras',
    material: 'aluminio',
    apoya: ['coq', 'coq'],
    hojas: 0,
  },
];

/** Lo que sostiene a cada una, hasta abajo. */
function sostienen(mira: Estado['mira']): ReadonlySet<Cimiento> {
  const suyos = LOSAS.find(({ id }) => id === mira)?.apoya ?? [];
  return new Set(suyos.flatMap((uno): readonly Cimiento[] => (uno === 'iris' ? ['iris', 'coq'] : [uno])));
}

/** Un trozo de cimiento, de una esquina a la otra. */
const bloque = (
  id: string,
  pieza: Cimiento,
  [x0, x1]: readonly [number, number],
  [z0, z1]: readonly [number, number],
  [y0, y1]: readonly [number, number],
  { luz, material = 'resina' }: { readonly luz: number; readonly material?: Material },
): Solido =>
  caja(id, pieza, [(x0 + x1) / 2, y0, (z0 + z1) / 2], [x1 - x0, y1 - y0, z1 - z0], material, { luz });

/** El nombre de un cimiento, en una placa encima de su borde de delante. */
const placa = (
  pieza: Cimiento,
  dice: string,
  [x, y, z]: V3,
  { ancho, cuerpo, luz }: { readonly ancho: number; readonly cuerpo: number; readonly luz: number },
): Solido =>
  caja(`${pieza}-nombre`, pieza, [x, y, z], [ancho, 0.12, 1.5], 'papel', {
    impresos: [letra(dice, cuerpo, [0, 0], { letra: 'interfaz' })],
    luz,
  });

function losCimientos({ mira }: Estado): readonly Solido[] {
  const suyos = sostienen(mira);
  const luz = (cual: Cimiento): number => (mira === cual ? 1 : suyos.has(cual) ? 0.4 : 0);
  const { a, b, c, d, e } = COLUMNA;
  const abajo = [0, PISO.cimiento] as const;
  // Debajo de Prusti, el primer cimiento acaba a la mitad y empieza el segundo.
  const corte = FILA.delante.z;
  return [
    bloque('prestamos-detras', 'prestamos', [a[0], b[1]], [Z.fondo, corte], abajo, { luz: luz('prestamos') }),
    bloque('prestamos-delante', 'prestamos', a, [corte, Z.delante], abajo, { luz: luz('prestamos') }),
    placa('prestamos', 'préstamos', [centroDe(a), PISO.cimiento, 3.4], {
      ancho: 4.9,
      cuerpo: 0.85,
      luz: luz('prestamos'),
    }),
    bloque('solucionador', 'solucionador', b, [corte + 0.12, Z.delante], abajo, { luz: luz('solucionador') }),
    placa('solucionador', 'solucionador', [centroDe(b), PISO.cimiento, 3.4], {
      ancho: 6.2,
      cuerpo: 0.82,
      luz: luz('solucionador'),
    }),
    bloque('coq', 'coq', [c[0], e[1]], [Z.fondo, Z.delante], abajo, { luz: luz('coq') }),
    placa('coq', 'Coq', [13.3, PISO.cimiento, 3.7], { ancho: 4, cuerpo: 1.15, luz: luz('coq') }),
    bloque('iris', 'iris', [c[0], d[1]], [Z.fondo, Z.iris], [PISO.cimiento, PISO.iris], {
      luz: luz('iris'),
      material: 'ceramica',
    }),
    placa('iris', 'Iris', [8, PISO.iris, 1.7], { ancho: 4, cuerpo: 1.15, luz: luz('iris') }),
  ];
}

const altoDe = (cual: Cimiento): number => (cual === 'iris' ? PISO.iris : PISO.cimiento);

/** Una herramienta: la losa con su nombre, los cuatro pilares y, si toca, lo que pone quien la usa. */
function herramienta(una: Losa, { mira }: Estado): readonly Solido[] {
  const { id, nombre, columna, fila, material, apoya, hojas } = una;
  const suya = COLUMNA[columna];
  const [x, ancho] = [centroDe(suya), anchoDe(suya)];
  const { z, alto } = FILA[fila];
  const viva = mira === id;
  const pilar = (cual: 0 | 1, lado: -1 | 1): Solido => {
    const suelo = altoDe(apoya[cual]);
    return {
      id: `${id}-pilar-${String(cual)}-${lado === 1 ? 'derecho' : 'izquierdo'}`,
      pieza: id,
      forma: 'cilindro',
      en: [x + lado * (ancho / 2 - 0.55), suelo, z + (cual === 0 ? -1 : 1) * (LOSA.fondo / 2 - 0.4)],
      mide: [0.5, alto - suelo, 0.5],
      material,
      luz: viva ? 1 : 0,
      ...SUBE,
    };
  };
  return [
    caja(`${id}-losa`, id, [x, alto, z], [ancho, LOSA.grosor, LOSA.fondo], material, {
      impresos: [letra(nombre, 1, [hojas > 0 ? -0.55 : 0, 0], { letra: 'interfaz' })],
      luz: viva ? 1 : 0,
      ...SUBE,
    }),
    pilar(0, -1),
    pilar(0, 1),
    pilar(1, -1),
    pilar(1, 1),
    ...(hojas === 0
      ? []
      : [
          {
            ...caja(
              `${id}-hojas`,
              id,
              [x + ancho / 2 - 0.62, alto + LOSA.grosor, z],
              [0.85, viva ? 0.22 : 0.02, 1.5],
              'papel',
              { luz: viva ? 0.5 : 0, ...SUBE },
            ),
            copias: { cuantas: [1, hojas, 1], paso: [0, viva ? 0.34 : 0.02, 0] },
          } satisfies Solido,
        ]),
  ];
}

const GRUPOS: readonly {
  readonly pieza: string;
  readonly dice: string;
  readonly va: readonly [number, number];
}[] = [
  { pieza: 'sin-unsafe', dice: 'Rust sin unsafe', va: [COLUMNA.a[0], COLUMNA.b[1]] },
  { pieza: 'con-unsafe', dice: 'con unsafe', va: COLUMNA.c },
  { pieza: 'otros-lenguajes', dice: 'otros lenguajes', va: [COLUMNA.d[0], COLUMNA.e[1]] },
];

/** El muro del fondo, con un letrero encima para cada grupo. */
const elMuro = (): readonly Solido[] =>
  GRUPOS.map(({ pieza, dice, va }) =>
    caja(
      `${pieza}-letrero`,
      pieza,
      [centroDe(va), PISO.iris, (Z.fondo + Z.muro) / 2],
      [anchoDe(va), FILA.detras.alto + LOSA.grosor - PISO.iris, Z.muro - Z.fondo],
      'carton',
      {
        tono: -0.15,
        impresos: [letra(dice, 1, [0, 0], { letra: 'interfaz' })],
        // Al sacar un grupo suben sus losas, y el letrero tiene que subir más.
        aparte: [0, 1.9, 0],
        turno: 0.2,
      },
    ),
  );

/** Lo que RefinedRust ha tomado de las otras dos. */
function deQuienViene({ mira }: Estado): readonly Solido[] {
  const { c, d } = COLUMNA;
  const encima = FILA.detras.alto + LOSA.grosor;
  const va = (id: string, de: V3, a: V3): readonly Solido[] =>
    flecha(id, 'refinedrust', de, a, { tendida: mira === 'refinedrust', arco: 0.7, radio: 0.12 });
  const llega = FILA.delante.alto + LOSA.grosor;
  return [
    ...va('de-rustbelt', [c[0] + 1, encima, FILA.detras.z + 0.9], [c[0] + 1, llega, FILA.delante.z - 0.9]),
    ...va('de-refinedc', [d[0] + 0.7, encima, FILA.detras.z + 0.9], [c[1] - 0.6, llega, FILA.delante.z - 1]),
  ];
}

const todo = (estado: Estado): readonly Solido[] => [
  ...losCimientos(estado),
  ...elMuro(),
  ...LOSAS.flatMap((una) => herramienta(una, estado)),
  ...deQuienViene(estado),
];

const { pose: POSE } = conCamara(todo(REPOSO), { grados: -7, altura: 47 });

export const montaje = (estado: Estado): Montaje => ({ metros: 1e-2, pose: POSE, solidos: todo(estado) });
