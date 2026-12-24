/**
 * Cada byte es un dado, y una chincheta señala el que dice si hay valor.
 *
 * Los de C++ van en la fila de detrás y los de Rust en la de delante, cada uno frente al que hace lo mismo. Los dados se
 * ponen de ocho en ocho, así que cada fila es una palabra. En C++ la chincheta está siempre en un dado que es solo para
 * ella, y detrás quedan siete de vidrio, que no usa nadie. En Rust está clavada, cuando cabe, encima del propio valor.
 *
 * Los que pueden llevar un número o un texto están con un número dentro.
 *
 * Una unidad es un centímetro de papel.
 */
import type { IdPieza } from '#dominio/compartido/identificadores.ts';
import { pasosDe, suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { verTodo } from '#dominio/montaje/formas.ts';
import type { Material, Montaje, Solido } from '#dominio/montaje/montaje.ts';
import lamina from './lamina.ts';

export interface Estado {
  /** Paso de `del-bool-al-texto` en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { paso: null };

export const estadoDelPaso = ((recorrido, paso) => {
  const cual = suRecorrido(
    lamina.recorridos.map(({ id }) => id),
    recorrido,
  );
  return { paso: suNumero(pasosDe(lamina, cual), paso) };
}) satisfies EstadoDelPaso<Estado>;

/** Para qué sirve un trozo. Lo que no lee nadie está `libre`. */
type Uso = 'valor' | 'marca' | 'libre';

export interface Trozo {
  readonly bytes: number;
  readonly uso: Uso;
  readonly pieza: IdPieza;
}

export interface Caja {
  readonly id: IdPieza;
  /** Los trozos, del primer byte al último. */
  readonly trozos: readonly Trozo[];
  /** Byte en el que se clava la chincheta. Con medio, entre dos, porque son todos los de esa palabra. */
  readonly chincheta: { readonly byte: number; readonly pieza: IdPieza };
}

const t = (bytes: number, uso: Uso, pieza: IdPieza): Trozo => ({ bytes, uso, pieza });

/** Lo que devuelven los programas del capítulo con `sizeof` y `size_of`, trozo a trozo. */
export const COLUMNAS: readonly { readonly cpp: Caja; readonly rust?: Caja }[] = [
  {
    cpp: {
      id: 'cpp-bool',
      trozos: [t(1, 'valor', 'cpp-bool/valor'), t(1, 'marca', 'cpp-bool/marca')],
      chincheta: { byte: 1, pieza: 'cpp-bool/marca' },
    },
    rust: {
      id: 'rust-bool',
      trozos: [t(1, 'valor', 'rust-bool')],
      chincheta: { byte: 0, pieza: 'rust-bool' },
    },
  },
  {
    cpp: {
      id: 'cpp-double',
      trozos: [
        t(8, 'valor', 'cpp-double/valor'),
        t(1, 'marca', 'cpp-double/marca'),
        t(7, 'libre', 'cpp-double/relleno'),
      ],
      chincheta: { byte: 8, pieza: 'cpp-double/marca' },
    },
    rust: {
      id: 'rust-f64',
      trozos: [t(8, 'marca', 'rust-f64'), t(8, 'valor', 'rust-f64')],
      chincheta: { byte: 3.5, pieza: 'rust-f64' },
    },
  },
  {
    cpp: {
      id: 'cpp-puntero',
      trozos: [t(8, 'valor', 'cpp-puntero'), t(1, 'marca', 'cpp-puntero'), t(7, 'libre', 'cpp-puntero')],
      chincheta: { byte: 8, pieza: 'cpp-puntero' },
    },
    rust: {
      id: 'rust-caja',
      trozos: [t(8, 'valor', 'rust-caja')],
      chincheta: { byte: 3.5, pieza: 'rust-caja' },
    },
  },
  {
    cpp: {
      id: 'con-fallo',
      trozos: [
        t(8, 'valor', 'con-fallo/hueco'),
        t(1, 'marca', 'con-fallo/marca'),
        t(7, 'libre', 'con-fallo/marca'),
      ],
      chincheta: { byte: 8, pieza: 'con-fallo/marca' },
    },
  },
  {
    cpp: {
      id: 'con-texto',
      trozos: [
        t(8, 'valor', 'con-texto/hueco'),
        t(24, 'libre', 'con-texto/hueco'),
        t(1, 'marca', 'con-texto/marca'),
        t(7, 'libre', 'con-texto/marca'),
      ],
      chincheta: { byte: 32, pieza: 'con-texto/marca' },
    },
    rust: {
      id: 'rust-texto',
      trozos: [
        t(8, 'marca', 'rust-texto/capacidad'),
        t(8, 'valor', 'rust-texto/resto'),
        t(8, 'libre', 'rust-texto/resto'),
      ],
      chincheta: { byte: 3.5, pieza: 'rust-texto/capacidad' },
    },
  },
];

export const PALABRA = 8;
export const bytesDe = ({ trozos }: Caja): number => trozos.reduce((suma, { bytes }) => suma + bytes, 0);

const DADO = { ancho: 0.9, alto: 0.9, fondo: 1.6 } as const;
/** De un byte al siguiente y de una palabra a la siguiente. */
const PASO = { x: 1, z: 1.8 } as const;
const BANDEJA = { alto: 0.35, labio: 2, borde: 0.4 } as const;
const CALLE = 3.4;
/** El borde de atrás de las dos filas de bandejas. */
const ATRAS = { cpp: -11, rust: 3.2 } as const;

const ASPECTO: Record<Uso, { readonly material: Material; readonly tono: number }> = {
  valor: { material: 'cobre', tono: 0.15 },
  marca: { material: 'laca', tono: 0.1 },
  libre: { material: 'vidrio', tono: 0 },
};

const anchoDe = (caja: Caja): number => Math.max(5, Math.min(bytesDe(caja), PALABRA) * PASO.x);
const ANCHOS = COLUMNAS.map(({ cpp, rust }) =>
  Math.max(anchoDe(cpp), rust === undefined ? 0 : anchoDe(rust)),
);
const TODO = ANCHOS.reduce((suma, ancho) => suma + ancho, 0) + CALLE * (ANCHOS.length - 1);
/** Dónde empieza cada columna. */
const EMPIEZA = ANCHOS.map(
  (_, columna) =>
    -TODO / 2 + ANCHOS.slice(0, columna).reduce((suma, ancho) => suma + ancho, 0) + CALLE * columna,
);

/** Los dados de un trozo, que puede pasar de una palabra a la siguiente. */
function dados(caja: Caja, x: number, z: number): readonly Solido[] {
  let byte = 0;
  return caja.trozos.flatMap(({ bytes, uso, pieza }, cual) => {
    const desde = byte;
    byte += bytes;
    // Cada trozo empieza en un múltiplo de ocho o cabe entero en su palabra.
    const enFila = Math.min(bytes, PALABRA);
    const primero = desde % PALABRA;
    return [
      {
        id: `${caja.id}-trozo-${cual}`,
        pieza,
        forma: 'caja',
        en: [x + PASO.x * (primero + 0.5), BANDEJA.alto, z + PASO.z * (Math.floor(desde / PALABRA) + 0.5)],
        mide: [DADO.ancho, uso === 'libre' ? DADO.alto / 2 : DADO.alto, DADO.fondo],
        ...ASPECTO[uso],
        copias: { cuantas: [enFila, 1, Math.ceil(bytes / PALABRA)], paso: [PASO.x, 0, PASO.z] },
        aparte: [0, 1.2 + 0.6 * cual, 0],
        turno: 0.2 + 0.15 * cual,
      } satisfies Solido,
    ];
  });
}

function conSuBandeja(caja: Caja, columna: number, atras: number): readonly Solido[] {
  const x = EMPIEZA[columna] ?? 0;
  const bytes = bytesDe(caja);
  const palabras = Math.ceil(bytes / PALABRA);
  const ancho = anchoDe(caja);
  const fondo = palabras * PASO.z + BANDEJA.labio;
  const { byte, pieza } = caja.chincheta;
  const clavada = [
    x + PASO.x * ((byte % PALABRA) + 0.5),
    atras + PASO.z * (Math.floor(byte / PALABRA) + 0.5),
  ] as const;
  const sale = { aparte: [0, 2.4, 0], turno: 0.7 } as const;
  return [
    {
      id: `${caja.id}-bandeja`,
      pieza: caja.id,
      forma: 'caja',
      en: [x + ancho / 2, 0, atras + fondo / 2 - BANDEJA.borde / 2],
      mide: [ancho + BANDEJA.borde * 2, BANDEJA.alto, fondo + BANDEJA.borde],
      material: 'papel',
      tono: 0.25,
      turno: 0,
      impresos: [
        {
          texto: bytes === 1 ? '1 byte' : `${bytes} bytes`,
          en: [0, fondo / 2 - 0.75],
          cuerpo: 1.75,
          letra: 'interfaz',
        },
      ],
    },
    ...dados(caja, x, atras),
    {
      id: `${caja.id}-aguja`,
      pieza,
      forma: 'cilindro',
      en: [clavada[0], BANDEJA.alto + DADO.alto, clavada[1]],
      mide: [0.2, 1.1, 0.2],
      material: 'estaño',
      ...sale,
    },
    {
      id: `${caja.id}-cabeza`,
      pieza,
      forma: 'esfera',
      en: [clavada[0], BANDEJA.alto + DADO.alto + 0.9, clavada[1]],
      mide: [1.05, 1.05, 1.05],
      material: 'oro',
      ...sale,
    },
  ];
}

const SOLIDOS: readonly Solido[] = COLUMNAS.flatMap(({ cpp, rust }, columna) => [
  ...conSuBandeja(cpp, columna, ATRAS.cpp),
  ...(rust === undefined ? [] : conSuBandeja(rust, columna, ATRAS.rust)),
]);

/** Los letreros de las dos filas, a la izquierda. */
const LETREROS: readonly Solido[] = (['cpp', 'rust'] as const).map((fila) => ({
  id: `letrero-${fila}`,
  forma: 'caja',
  en: [-TODO / 2 - 5.4, 0, ATRAS[fila] + 1.2],
  mide: [6, 0.3, 2.6],
  material: 'carton',
  tono: fila === 'cpp' ? 0.1 : -0.1,
  turno: 0,
  impresos: [{ texto: fila === 'cpp' ? 'C++' : 'Rust', en: [0, 0], cuerpo: 1.7, letra: 'interfaz' }],
}));

/** Al hablar de una caja se enciende su chincheta, y al hablar de los bytes que no usa nadie, también ellos. */
function solidosDe({ paso }: Estado): readonly Solido[] {
  const pieza = paso === null ? undefined : lamina.recorridos[0]?.pasos[paso]?.pieza;
  const cabeza = `${pieza?.split('/')[0] ?? ''}-cabeza`;
  return [...LETREROS, ...SOLIDOS].map((solido) =>
    solido.id === cabeza || (pieza === 'cpp-double/relleno' && solido.pieza === pieza)
      ? { ...solido, luz: 0.7 }
      : solido,
  );
}

/** La misma en todos los pasos: si se calculara en cada uno, la lámina daría saltos. */
const POSE = verTodo(solidosDe(REPOSO), { grados: 0, altura: 48 });

export const montaje = (estado: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(estado),
});
