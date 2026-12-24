/**
 * Las siete vueltas de «patata$», una por fila, y de L a F un hilo por letra.
 *
 * Cada fila es un círculo, así que detrás de su última letra vuelve a venir la primera. Por eso F está dos veces: la
 * que abre la fila, de cartón, y otra detrás de L. Entre las dos gruesas solo hay hilos, atados a una clavija de cada
 * letra de L y a la de la misma letra en F. Los de las aes no se cruzan entre ellos, y los de las tes tampoco: es lo
 * que dice el capítulo del orden, y para verlo no puede haber nada debajo. Los de letras distintas sí se cruzan, y por
 * eso van a cuatro alturas.
 *
 * El peón marca la fila en la que se está al volver. La horquilla, las filas que quedan al buscar, que al empezar son
 * todas. Delante va saliendo el texto, o el patrón según se lee.
 *
 * Ejes: x a la derecha, y hacia arriba, z hacia quien mira. Una unidad es un centímetro de papel.
 */
import { suNumero, suRecorrido } from '#dominio/montaje/contrato.ts';
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { bandeja, caja, letra, tarjeta, verTodo } from '#dominio/montaje/formas.ts';
import type { Mas } from '#dominio/montaje/formas.ts';
import type { Impreso, Material, Montaje, Solido, V3 } from '#dominio/montaje/montaje.ts';

export interface Estado {
  readonly recorrido: 'volver' | 'buscar-ata';
  /** Paso del recorrido de la lámina en el que se está. `null` en reposo. */
  readonly paso: number | null;
}

export const REPOSO: Estado = { recorrido: 'volver', paso: null };

const TEXTO = 'patata$';
const PATRON = 'ata';
const N = TEXTO.length;

/** Las vueltas, en orden. El $ va antes que las letras también en ASCII. */
export const VUELTAS: readonly string[] = Array.from(
  TEXTO,
  (_, i) => TEXTO.slice(i) + TEXTO.slice(0, i),
).sort((una, otra) => (una < otra ? -1 : 1));
const primeraDe = (fila: number): string => VUELTAS[fila]?.[0] ?? '';
const ultimaDe = (fila: number): string => VUELTAS[fila]?.[N - 1] ?? '';

const FILAS: readonly number[] = VUELTAS.map((_, fila) => fila);

/** Cuántas letras iguales hay por encima en su columna, contando la propia. */
const cualEs = (columna: (fila: number) => string, fila: number): number =>
  FILAS.filter((otra) => otra <= fila && columna(otra) === columna(fila)).length;

/** La fila de F en la que está la letra que hay en L en esta fila. */
export const saltoDe = (fila: number): number =>
  FILAS.findIndex(
    (otra) => primeraDe(otra) === ultimaDe(fila) && cualEs(primeraDe, otra) === cualEs(ultimaDe, fila),
  );

/** Lo que cambia de un paso a otro. */
interface Momento {
  /** La fila en la que está el peón. */
  readonly fila: number;
  /** La primera y la última de las filas que quedan. `null` si no se está buscando. */
  readonly quedan: readonly [number, number] | null;
  /** Las letras de L que se están leyendo, por su fila. */
  readonly leidas: readonly number[];
  /** Los saltos que se acaban de dar, por la fila de la que salen. */
  readonly saltos: readonly number[];
  /** Cuántas letras se llevan escritas del texto, o leídas del patrón. Siempre de atrás adelante. */
  readonly van: number;
}

const QUIETO: Momento = { fila: 0, quedan: null, leidas: [], saltos: [], van: 0 };

/** Cada paso de los recorridos de la lámina, contado desde 0. */
export const PASOS: Readonly<Record<Estado['recorrido'], readonly Momento[]>> = {
  volver: [
    QUIETO,
    { ...QUIETO, leidas: [0], van: 1 },
    { ...QUIETO, fila: 1, saltos: [0], van: 1 },
    { ...QUIETO, fila: 1, leidas: [1], van: 2 },
    { ...QUIETO, fila: 5, saltos: [1], van: 2 },
    { ...QUIETO, fila: 3, saltos: [5, 2, 6], van: 5 },
    { ...QUIETO, fila: 4, saltos: [3], van: 6 },
    { ...QUIETO, fila: 4, leidas: [4], van: 6 },
  ],
  'buscar-ata': [
    { ...QUIETO, quedan: [1, 3], van: 1 },
    { ...QUIETO, quedan: [1, 3], leidas: [1, 2], van: 1 },
    { ...QUIETO, quedan: [5, 6], saltos: [1, 2], van: 2 },
    { ...QUIETO, quedan: [5, 6], leidas: [5, 6], van: 2 },
    { ...QUIETO, quedan: [2, 3], saltos: [5, 6], van: 3 },
  ],
};

export const estadoDelPaso = ((recorrido, paso) => {
  const suyo = suRecorrido(PASOS, recorrido);
  return { recorrido: suyo, paso: suNumero(PASOS[suyo], paso) };
}) satisfies EstadoDelPaso<Estado>;

const PASO_DE_FILA = 1.74;
const FONDO = 1.48;
/** Las de en medio son de cartón fino. L y la F de detrás, gruesas, porque son las que se usan. */
const FINA = 1.52;
const FINO = 0.35;
const GRUESA = 3.2;
const GRUESO = 1;
/** La bandeja de abajo y, encima, la cama de cada columna: es lo que se ve entre dos filas. */
const CAMA = 0.15;
const SUELO = 0.2 + CAMA;

/** El centro de cada cosa, de izquierda a derecha. */
const X_DE_F = -9.7;
const xFina = (columna: number): number => X_DE_F + columna * (FINA + 0.05);
const X_DE_L = xFina(N - 2) + FINA / 2 + 0.3 + GRUESA / 2;
const X_DE_LA_OTRA_F = X_DE_L + GRUESA + 6.6;
const zDe = (fila: number): number => (fila - (N - 1) / 2) * PASO_DE_FILA;

/**
 * Al despiezar, L, los hilos y la otra F se van juntos a la derecha. Cada hilo sigue atado a su letra, y la sombra de
 * las de en medio, que suben, cae en la bandeja y no en L.
 */
const A_LA_DERECHA = 1.3;
/** Todo lo de un lado sale a la vez, cada cosa más lejos cuanto más afuera está. Por turnos, se atravesarían. */
const DERECHA = 0.1;
const IZQUIERDA = 0.2;

/** Dónde se ata el hilo en una ficha gruesa: en el borde que da al hueco. */
const CLAVIJA = GRUESA / 2 - 0.3;

/** Una letra con el número que le toca entre las iguales, contando desde arriba. Si es la única, sin número. */
const conSuNumero = (columna: (fila: number) => string, fila: number, x: number): readonly Impreso[] => {
  const cual = columna(fila);
  return FILAS.filter((otra) => columna(otra) === cual).length > 1
    ? [letra(cual, 1.75, [x - 0.42, 0]), letra(String(cualEs(columna, fila)), 1.33, [x + 0.42, 0.2])]
    : [letra(cual, 1.75, [x, 0])];
};

const quedaDentro = ({ quedan }: Momento, fila: number): boolean =>
  quedan !== null && fila >= quedan[0] && fila <= quedan[1];
const encendida = (si: boolean): { readonly luz?: number } => (si ? { luz: 0.6 } : {});

/** Las seis primeras letras de una fila. Al buscar se encienden las que coinciden con lo que se lleva leído. */
const finas = (momento: Momento): readonly Solido[] =>
  FILAS.flatMap((fila) =>
    Array.from(VUELTAS[fila]?.slice(0, N - 1) ?? '', (cual, columna) =>
      caja(
        `fina-${String(fila)}-${String(columna)}`,
        fila === 0 ? 'matriz/dolar' : columna === 0 ? 'primera' : 'matriz/medio',
        [xFina(columna), SUELO, zDe(fila)],
        [FINA, FINO, FONDO],
        'carton',
        {
          tono: columna === 0 ? 0.45 : (fila + columna) % 2 === 0 ? 0.12 : -0.08,
          ...encendida(quedaDentro(momento, fila) && columna < momento.van),
          ...(columna === 0
            ? { aparte: [-0.6, 0, 0], turno: IZQUIERDA }
            : { aparte: [0, 1.7, 0], turno: 0.3 + columna * 0.05 }),
          impresos: [letra(cual, 1.5)],
        },
      ),
    ),
  );

/** L y la F que tiene detrás. La letra se corre hacia el lado que no lleva clavija. */
const GRUESAS: Readonly<
  Record<
    'l' | 'f',
    {
      readonly x: number;
      readonly letraDe: (fila: number) => string;
      readonly corrida: number;
      readonly pieza: string;
      readonly piezas: Readonly<Record<string, string>>;
    }
  >
> = {
  l: {
    x: X_DE_L,
    letraDe: ultimaDe,
    corrida: -0.55,
    pieza: 'ultima',
    piezas: { a: 'ultima/aes', t: 'ultima/tes', $: 'ultima/dolar' },
  },
  f: {
    x: X_DE_LA_OTRA_F,
    letraDe: primeraDe,
    corrida: 0.45,
    pieza: 'primera',
    piezas: { a: 'primera/aes', t: 'primera/tes', p: 'primera/pe' },
  },
};

const gruesas = (cual: 'l' | 'f', luce: (fila: number) => boolean): readonly Solido[] => {
  const { x, letraDe, corrida, pieza, piezas } = GRUESAS[cual];
  return FILAS.map((fila) =>
    caja(
      `${cual}-${String(fila)}`,
      piezas[letraDe(fila)] ?? pieza,
      [x, SUELO, zDe(fila)],
      [GRUESA, GRUESO, FONDO],
      'papel',
      {
        tono: fila % 2 === 0 ? 0.3 : -0.1,
        ...encendida(luce(fila)),
        aparte: [A_LA_DERECHA, 0, 0],
        turno: DERECHA,
        impresos: conSuNumero(letraDe, fila, corrida),
      },
    ),
  );
};

/** De qué es el hilo de cada letra y a qué altura va, para que los de letras distintas se crucen sin tocarse. */
const HILOS: Readonly<Record<string, { readonly material: Material; readonly alto: number }>> = {
  a: { material: 'cobre', alto: 0.18 },
  t: { material: 'oro', alto: 0.42 },
  p: { material: 'estaño', alto: 0.66 },
  $: { material: 'tungsteno', alto: 0.9 },
};

/** Un hilo tenso de cada letra de L a la misma en F, y las dos clavijas en las que se ata. */
const hilos = ({ saltos }: Momento): readonly Solido[] =>
  FILAS.flatMap((fila): readonly Solido[] => {
    const { material, alto } = HILOS[ultimaDe(fila)] ?? { material: 'cobre', alto: 1 };
    const y = SUELO + GRUESO + alto;
    const de: V3 = [X_DE_L + CLAVIJA, y, zDe(fila)];
    const a: V3 = [X_DE_LA_OTRA_F - CLAVIJA, y, zDe(saltoDe(fila))];
    const dado = saltos.includes(fila);
    const comun = {
      pieza: 'salto',
      material,
      ...(dado ? { luz: 1 } : {}),
      aparte: [A_LA_DERECHA, 0, 0],
      turno: DERECHA,
    } as const;
    return [
      { ...comun, id: `hilo-${String(fila)}`, forma: 'hilo', en: de, hasta: a, radio: dado ? 0.15 : 0.07 },
      ...[de, a].map(([x, , z], cabo): Solido => ({
        ...comun,
        id: `clavija-${String(fila)}-${String(cabo)}`,
        forma: 'cilindro',
        en: [x, SUELO + GRUESO, z],
        mide: [0.36, alto + 0.12, 0.36],
      })),
    ];
  });

/** Los números de las filas, a los dos lados. Van en negro para que el 1 de la fila no se lea junto al de «a 1». */
const numeros = (lado: string, x: number, alto: number, aparte: V3, turno: number): readonly Solido[] =>
  FILAS.map((fila) =>
    caja(`numero-${lado}-${String(fila)}`, 'matriz', [x, SUELO, zDe(fila)], [1.1, alto, FONDO], 'resina', {
      aparte,
      turno,
      impresos: [letra(String(fila), 1.45, [0, 0], { tinta: 'claro' })],
    }),
  );
const NUMEROS_DELANTE = numeros('delante', X_DE_F - FINA / 2 - 0.75, FINO, [-1.2, 0, 0], IZQUIERDA);
const NUMEROS_DETRAS = numeros(
  'detras',
  X_DE_LA_OTRA_F + GRUESA / 2 + 0.75,
  GRUESO,
  [A_LA_DERECHA + 0.6, 0, 0],
  DERECHA,
);

/** Cómo se llama cada columna, detrás de la fila 0. */
const nombre = (id: string, texto: 'F' | 'L', x: number, grosor: number, sale: Mas): Solido =>
  tarjeta(
    `nombre-${id}`,
    texto === 'F' ? 'primera' : 'ultima',
    [x, SUELO, zDe(0) - 1.75],
    { renglones: [texto], cuerpo: 1.5, ancho: FINA, fondo: 1.45, grosor, material: 'carton' },
    sale,
  );

const X_DEL_PEON = X_DE_LA_OTRA_F + GRUESA / 2 + 2.5;

/** El peón, en la fila que se está leyendo. Al buscar no hace falta, y espera delante. */
function peon({ fila, quedan }: Momento): readonly Solido[] {
  const z = quedan === null ? zDe(fila) : DELANTE;
  return (
    [
      { id: 'peon-base', forma: 'cilindro', mide: [1.5, 0.35, 1.5], sube: 0 },
      { id: 'peon-cuerpo', forma: 'cilindro', mide: [0.85, 1.1, 0.85], sube: 0.35 },
      { id: 'peon-cabeza', forma: 'esfera', mide: [1.1, 1.1, 1.1], sube: 1.25 },
    ] as const
  ).map(({ id, forma, mide, sube }) => ({
    id,
    pieza: 'salto',
    forma,
    en: [X_DEL_PEON, sube, z],
    mide,
    material: 'laca',
    aparte: [A_LA_DERECHA + 1.2, 0, 0],
    turno: DERECHA,
  }));
}

/**
 * La horquilla que coge las filas que quedan, con una púa por detrás de la primera y otra por delante de la última,
 * metidas entre las filas para no tapar ninguna letra. Antes de leer ninguna quedan las siete.
 */
function horquilla({ quedan }: Momento): readonly Solido[] {
  const [desde, hasta] = quedan ?? [0, N - 1];
  const desdeX = X_DE_F - FINA / 2 - 1.8;
  const hastaX = xFina(N - 2) + FINA / 2;
  const puaDe = FINO + 0.06;
  const arriba = zDe(desde) - PASO_DE_FILA / 2;
  const abajo = zDe(hasta) + PASO_DE_FILA / 2;
  const suya = (id: string, en: V3, mide: V3): Solido =>
    caja(`horquilla-${id}`, 'intervalo', en, mide, 'laca', { aparte: [-1.9, 0, 0], turno: IZQUIERDA });
  const pua = (id: string, z: number): Solido =>
    suya(id, [(desdeX + hastaX) / 2, SUELO, z], [hastaX - desdeX, puaDe, 0.18]);
  return [
    suya('lomo', [desdeX, 0, (arriba + abajo) / 2], [0.5, SUELO + puaDe, abajo - arriba + 0.18]),
    pua('de-detras', arriba),
    pua('de-delante', abajo),
  ];
}

const DELANTE = zDe(N - 1) + 2.5;

/** Delante, el texto que va saliendo, debajo de las columnas de su fila. Al buscar, el patrón entero. */
const tira = ({ quedan, van }: Momento): readonly Solido[] =>
  FILAS.map((lugar): Solido => {
    // El $ del texto se sabe desde el principio, y por eso no cuenta entre las que van.
    const [todo, sabidas] = quedan === null ? [TEXTO, van + 1] : [PATRON, van];
    const cual = todo[lugar] ?? '';
    const sabida = cual !== '' && lugar >= todo.length - sabidas;
    const gordo = lugar === N - 1;
    return caja(
      `tira-${String(lugar)}`,
      'matriz',
      [gordo ? X_DE_L : xFina(lugar), 0, DELANTE],
      [gordo ? GRUESA : FINA, sabida ? 0.6 : 0.12, 1.7],
      sabida ? 'papel' : 'carton',
      {
        tono: sabida ? 0.4 : -0.3,
        aparte: [0, 0, 1],
        turno: 0.7,
        impresos: sabida || quedan !== null ? (cual === '' ? [] : [letra(cual, 1.6)]) : [],
      },
    );
  });

/**
 * La cama de una columna, desde detrás de su nombre hasta la última fila. Asoma alrededor de sus fichas, y al tocar la
 * columna se ve entera, aunque sus letras sean de otras piezas.
 */
function cama(id: string, pieza: string, [x0, x1]: readonly [number, number], mas: Mas = {}): Solido {
  const z0 = zDe(0) - (pieza === 'matriz/medio' ? FONDO / 2 + 0.1 : 2.6);
  const z1 = zDe(N - 1) + FONDO / 2 + 0.2;
  return caja(
    `cama-${id}`,
    pieza,
    [(x0 + x1) / 2, SUELO - CAMA, (z0 + z1) / 2],
    [x1 - x0, CAMA, z1 - z0],
    'carton',
    { tono: -0.45, ...mas },
  );
}

function solidosDe(momento: Momento): readonly Solido[] {
  const { leidas, saltos } = momento;
  const llegan = saltos.map(saltoDe);
  const alaDerecha: Mas = { aparte: [A_LA_DERECHA, 0, 0], turno: DERECHA };
  const alaIzquierda: Mas = { aparte: [-0.6, 0, 0], turno: IZQUIERDA };
  const [fina, gruesa] = [FINA / 2, GRUESA / 2];
  const deLaMatriz = [
    cama('primera', 'primera', [X_DE_F - fina - 0.1, X_DE_F + fina], alaIzquierda),
    cama('medio', 'matriz/medio', [xFina(1) - fina, xFina(N - 2) + fina + 0.1]),
    cama('ultima', 'ultima', [X_DE_L - gruesa - 0.1, X_DE_L + gruesa + 0.15], alaDerecha),
    ...finas(momento),
    ...gruesas('l', (fila) => leidas.includes(fila) || saltos.includes(fila)),
    ...NUMEROS_DELANTE,
    nombre('primera', 'F', X_DE_F, FINO, alaIzquierda),
    nombre('ultima', 'L', X_DE_L, GRUESO, alaDerecha),
  ];
  const deLaOtraF = [
    cama(
      'la-otra-primera',
      'primera',
      [X_DE_LA_OTRA_F - gruesa - 0.15, X_DE_LA_OTRA_F + gruesa + 0.1],
      alaDerecha,
    ),
    ...gruesas('f', (fila) => llegan.includes(fila) || quedaDentro(momento, fila)),
    ...NUMEROS_DETRAS,
    nombre('la-otra-primera', 'F', X_DE_LA_OTRA_F, GRUESO, alaDerecha),
  ];
  const suelo = { margen: 0.25, grosor: SUELO - CAMA };
  return [
    bandeja('suelo-de-la-matriz', 'matriz', deLaMatriz, suelo, { tono: -0.2 }),
    bandeja('suelo-de-la-otra-f', 'matriz', deLaOtraF, suelo, { tono: -0.2, ...alaDerecha }),
    ...deLaMatriz,
    ...deLaOtraF,
    ...hilos(momento),
    ...peon(momento),
    ...horquilla(momento),
    ...tira(momento),
  ];
}

const POSE = verTodo(solidosDe(QUIETO), { grados: -9, altura: 54 });

export const montaje = ({ recorrido, paso }: Estado): Montaje => ({
  metros: 0.01,
  pose: POSE,
  solidos: solidosDe(PASOS[recorrido][paso ?? 0] ?? QUIETO),
});
