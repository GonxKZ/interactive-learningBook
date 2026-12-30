/**
 * La casa en cada caso, dos veces: como árbol de objetos y como array. Las posiciones no se escriben a mano. Las calcula
 * `coloca`, que hace lo mismo que la función del capítulo, también cuando el array está mal ordenado.
 */
import type { EstadoDelPaso } from '#dominio/montaje/contrato.ts';
import { pasosDe } from '#dominio/montaje/formas.ts';

/** Quién es cada pieza, esté donde esté en el array. */
export type Quien = 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export interface Pieza {
  readonly quien: Quien;
  /** El sitio de su padre en el array, o −1. */
  readonly padre: number;
  /** Respecto al padre. */
  readonly x: number;
  readonly y: number;
  readonly dibujo: boolean;
}
export type Escena = readonly Pieza[];

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Las siete de `siete.cpp`: la casa y dos ventanas, cada una con su cristal y su cortina. */
export const CASA: Escena = [
  { quien: 0, padre: -1, x: 100, y: 50, dibujo: false },
  { quien: 1, padre: 0, x: 0, y: 10, dibujo: false },
  { quien: 2, padre: 1, x: 0, y: 0, dibujo: true },
  { quien: 3, padre: 1, x: 2, y: 2, dibujo: true },
  { quien: 4, padre: 0, x: 20, y: 10, dibujo: false },
  { quien: 5, padre: 4, x: 0, y: 0, dibujo: true },
  { quien: 6, padre: 4, x: 2, y: 2, dibujo: true },
];

/**
 * Una pasada de principio a fin, como la del capítulo. `antes` es lo que quedó escrito en el fotograma anterior. Si un
 * padre va detrás de su hijo, el hijo lee eso.
 */
export function coloca(escena: Escena, antes: readonly Punto[] = []): readonly Punto[] {
  const salen = escena.map((_, i): Punto => antes[i] ?? { x: 0, y: 0 });
  escena.forEach(({ padre, x, y }, i) => {
    const suyo = salen[padre];
    salen[i] = suyo === undefined ? { x, y } : { x: x + suyo.x, y: y + suyo.y };
  });
  return salen;
}

function suya(escena: Escena, i: number): Pieza {
  const una = escena[i];
  if (una === undefined) throw new RangeError(`No hay ninguna pieza en el sitio ${String(i)}`);
  return una;
}
/** La misma escena con sus posiciones escritas encima, que es lo que no hay que hacer. */
const encima = (escena: Escena): Escena =>
  coloca(escena).map((punto, i): Pieza => ({ ...suya(escena, i), ...punto }));

export interface Estado {
  /** Lo que hay en los objetos y lo que hay en el array. Casi siempre es lo mismo. */
  readonly arbol: Escena;
  readonly filas: Escena;
  /** Lo que hay escrito en la otra tira, por sitios. Lo que no se ha colocado está en blanco. */
  readonly pantalla: readonly (Punto | undefined)[];
  /** Lo que se ve de la casa. Si no se dice, todo lo que se ha colocado en su sitio. */
  readonly vistas?: readonly Quien[];
  /** La llamada que se sigue: a quién ha llegado, si está pasando por la tabla, y la posición que lleva. */
  readonly llamada?: { readonly a: Quien; readonly porLaTabla?: true; readonly lleva: Punto };
  /** Los objetos a los que todavía no señala nadie. */
  readonly sueltos: readonly Quien[];
  /**
   * La casa está metida en su primera ventana, y aquí va lo que lleva cada llamada que espera, de la primera a la última.
   * Si no hay ninguna, es que todavía no se la ha llamado.
   */
  readonly dentroDeSi?: readonly Punto[];
  /** Lo que se está contando: los trozos que hay que ir a buscar, en orden, o las líneas del array. */
  readonly cuentan?: 'trozos' | 'lineas';
  readonly luces: readonly string[];
}

/** Las dos maneras con la misma escena, y todo colocado. */
const con = (escena: Escena, mas: Partial<Estado> = {}): Estado => ({
  arbol: escena,
  filas: escena,
  pantalla: coloca(escena),
  sueltos: [],
  luces: [],
  ...mas,
});
export const REPOSO: Estado = con(CASA);

const CERO: Punto = { x: 0, y: 0 };
const EN_LA_CASA: Punto = { x: 100, y: 50 };
const EN_LA_VENTANA: Punto = { x: 100, y: 60 };

/** Lo que se corre la casa cuando alguien la arrastra. */
export const CORRE = 6;
const CORRIDA: Escena = CASA.map((una) => (una.quien === 0 ? { ...una, x: una.x + CORRE } : una));

const MACETA: Pieza = { quien: 7, padre: 1, x: 4, y: 14, dibujo: true };
const CON_MACETA: Escena = [...CASA, MACETA];

/** Un ojo de buey en lugar de la segunda ventana: un dibujo donde había un grupo. */
const CON_OJO: Escena = [...CASA.slice(0, 4), { quien: 8, padre: 0, x: 20, y: 10, dibujo: true }];

/** Se quita la primera ventana y las de detrás se corren tres sitios. Primero, sin tocar los números de sus padres. */
const SIN_NUMERAR: Escena = [...CASA.slice(0, 1), ...CASA.slice(4)];
const SIN_VENTANA: Escena = SIN_NUMERAR.map((una) =>
  una.padre > 3 ? { ...una, padre: una.padre - 3 } : una,
);

/** El cristal y la cortina delante de su ventana. El árbol es el mismo y el orden, no. */
const MAL_ORDENADA: Escena = [
  suya(CASA, 0),
  { ...suya(CASA, 2), padre: 3 },
  { ...suya(CASA, 3), padre: 3 },
  suya(CASA, 1),
  ...CASA.slice(4),
];
const UN_FOTOGRAMA = coloca(MAL_ORDENADA);
const DOS_FOTOGRAMAS = coloca(MAL_ORDENADA, UN_FOTOGRAMA);
const MAL_Y_CORRIDA: Escena = MAL_ORDENADA.map((una) =>
  una.quien === 0 ? { ...una, x: una.x + CORRE } : una,
);

/**
 * Con la casa dentro de su ventana, lo que recibe cada una: la casa, la ventana, otra vez la casa… Todas suman lo suyo y
 * llaman con lo que sale, y ninguna termina.
 */
export function sinFin(cuantas: number): readonly Punto[] {
  const reciben: Punto[] = [];
  let lleva = CERO;
  for (let i = 0; i < cuantas; i++) {
    reciben.push(lleva);
    const { x, y } = suya(CASA, i % 2);
    lleva = { x: lleva.x + x, y: lleva.y + y };
  }
  return reciben;
}
/** Las llamadas que se dibujan antes de los puntos suspensivos. */
export const SE_DIBUJAN = 8;
const EN_SI_MISMA: Escena = CASA.map((una) => (una.quien === 0 ? { ...una, padre: 1 } : una));

export const estadoDelPaso = pasosDe<Estado>({
  'de-puntero-en-puntero': [
    con(CASA, { vistas: [0], luces: ['casa'], llamada: { a: 0, lleva: CERO } }),
    con(CASA, { vistas: [0], luces: ['hijos'], llamada: { a: 0, lleva: EN_LA_CASA } }),
    con(CASA, { vistas: [0, 1], luces: ['ventana-1'], llamada: { a: 1, lleva: EN_LA_CASA } }),
    con(CASA, { vistas: [0, 1, 2], luces: ['dibujo-2'], llamada: { a: 2, lleva: EN_LA_VENTANA } }),
    con(CASA, {
      vistas: [0, 1, 2],
      luces: ['tabla'],
      llamada: { a: 2, porLaTabla: true, lleva: EN_LA_VENTANA },
    }),
    con(CASA, {
      vistas: [0, 1, 2, 3],
      luces: ['dibujo-3'],
      llamada: { a: 3, lleva: EN_LA_VENTANA },
    }),
  ],
  'de-principio-a-fin': [
    { hasta: 1, luces: ['sitio-0'] },
    { hasta: 2, luces: ['sitio-1', 'sale-1'] },
    { hasta: 3, luces: ['sitio-2', 'sale-2', 'vista-2'] },
    { hasta: 4, luces: ['linea'] },
  ].map(({ hasta, luces }) => con(CASA, { pantalla: coloca(CASA).slice(0, hasta), luces })),
  'cuantas-lineas': [con(CASA, { cuentan: 'trozos' }), con(CASA, { cuentan: 'lineas', luces: ['linea'] })],
  'se-mueve-la-casa': [
    { ...REPOSO, arbol: CORRIDA, luces: ['casa'] },
    { ...REPOSO, arbol: CORRIDA, filas: CORRIDA, luces: ['sitio-0'] },
    con(CORRIDA, { luces: ['pantalla'] }),
  ],
  'otro-hijo': [
    { ...REPOSO, arbol: CON_OJO, luces: ['dibujo-8'] },
    {
      ...REPOSO,
      arbol: CON_OJO,
      luces: ['hijos', 'dibujo-8'],
      llamada: { a: 8, lleva: EN_LA_CASA },
    },
    con(CON_OJO, { luces: ['sitio-8', 'vista-8'] }),
  ],
  'una-maceta': [
    { ...REPOSO, arbol: CON_MACETA, sueltos: [7], luces: ['dibujo-7'] },
    { ...REPOSO, arbol: CON_MACETA, luces: ['suyos-1'] },
    con(CON_MACETA, { luces: ['sitio-7', 'sale-7', 'vista-7'] }),
  ],
  'se-quita-una-ventana': [
    { ...REPOSO, arbol: SIN_VENTANA, luces: ['hijos'] },
    {
      ...REPOSO,
      arbol: SIN_VENTANA,
      filas: SIN_NUMERAR,
      pantalla: coloca(SIN_VENTANA).slice(0, 2),
      luces: ['padre-5', 'padre-6'],
    },
    con(SIN_VENTANA, { luces: ['padre-5', 'padre-6', 'sale-5', 'sale-6'] }),
  ],
  'hijo-antes-que-padre': [
    con(MAL_ORDENADA, { arbol: CASA, pantalla: UN_FOTOGRAMA, luces: ['sitio-2', 'sitio-3'] }),
    con(MAL_ORDENADA, { arbol: CASA, pantalla: DOS_FOTOGRAMAS }),
    con(MAL_Y_CORRIDA, {
      arbol: CORRIDA,
      pantalla: coloca(MAL_Y_CORRIDA, DOS_FOTOGRAMAS),
      luces: ['sitio-2', 'sitio-3', 'vista-2', 'vista-3'],
    }),
  ],
  'dentro-de-si-misma': [
    { ...REPOSO, dentroDeSi: [], luces: ['suyos-1', 'vuelve'] },
    { ...REPOSO, dentroDeSi: sinFin(4), luces: ['casa', 'vuelve'] },
    { ...REPOSO, dentroDeSi: sinFin(SE_DIBUJAN), luces: ['pila'] },
    con(EN_SI_MISMA, {
      arbol: CASA,
      dentroDeSi: [],
      pantalla: coloca(EN_SI_MISMA, coloca(CASA)),
      vistas: [],
      luces: ['sitio-0', 'padre-0', 'sale-0', 'pantalla'],
    }),
  ],
  'escribir-encima': [
    { ...REPOSO, filas: encima(CASA), pantalla: [], luces: ['encima'] },
    { ...REPOSO, filas: encima(encima(CASA)), pantalla: [], luces: ['encima'] },
  ],
}) satisfies EstadoDelPaso<Estado>;

/** Lo que hay que ir a buscar para colocarlo todo con objetos, en el orden en que se va. */
export const TROZOS: readonly string[] = [
  'casa',
  'hijos',
  'ventana-1',
  'suyos-1',
  'dibujo-2',
  'dibujo-3',
  'ventana-4',
  'suyos-4',
  'dibujo-5',
  'dibujo-6',
];

/** Los hijos de una pieza, en el orden en que los tiene. */
export const hijosDe = (escena: Escena, quien: Quien): Escena => {
  const sitio = escena.findIndex((una) => una.quien === quien);
  return escena.filter(({ padre }) => sitio >= 0 && padre === sitio);
};

/** Dónde ha caído cada pieza de las que se ven. Lo que cae fuera de la casa no se dibuja. */
export function seVe({ filas, pantalla, vistas }: Estado): ReadonlyMap<Quien, Punto> {
  const casa = pantalla[0] ?? EN_LA_CASA;
  const cerca = ({ x, y }: Punto): boolean => x >= casa.x - CORRE && y >= casa.y && x < casa.x + 40;
  const todas = filas.flatMap(({ quien }, i): (readonly [Quien, Punto])[] => {
    // Cuando se escribe encima, la posición está en la propia pieza.
    const punto = pantalla.length === 0 ? filas[i] : pantalla[i];
    return punto !== undefined && cerca(punto) ? [[quien, { x: punto.x, y: punto.y }]] : [];
  });
  return new Map(todas.filter(([quien]) => vistas?.includes(quien) ?? true));
}
