/**
 * Las ocho paredes, el árbol que se hace con ellas y el programa que lo recorre, en pequeño. Las cuentas son las de `bsp.hpp`,
 * en el mismo orden, así que lo que se ve en cada paso es lo que haría el programa del capítulo con esas paredes y ese ojo.
 *
 * Aquí no se dibuja nada. Un estado dice dónde está el ojo, qué nodos hay, a cuáles ha llegado el recorrido, qué ha salido y
 * qué columnas de la imagen ha pintado cada pared.
 */

export type Punto = readonly [x: number, y: number];
export type Letra = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
/** Una pared, o el trozo que queda delante de la recta que la ha partido, que lleva un 2. */
export type Quien = Letra | 'E2' | 'F2';
export type Lado = 'delante' | 'detras';
export interface Pared {
  readonly id: Quien;
  readonly de: Punto;
  readonly a: Punto;
}
export type Pieza =
  | 'mapa'
  | 'ojo'
  | 'pantalla'
  | 'derecha'
  | 'torcida'
  | 'cara'
  | 'corte'
  | 'delante'
  | 'detras'
  | 'cuenta'
  | 'pared-e'
  | 'arbol'
  | 'raiz'
  | 'nodo-b'
  | 'vacio'
  | 'salida';

/* — El mapa ——————————————————————————————————————————————————————————————————————————————————————————————————— */

/** En el orden en que están escritas, que es el del programa. Lo de delante queda fuera de la columna. */
export const PAREDES: readonly Pared[] = [
  { id: 'A', de: [2, 2], a: [2, 6] },
  { id: 'B', de: [2, 6], a: [6, 6] },
  { id: 'C', de: [6, 6], a: [6, 2] },
  { id: 'D', de: [6, 2], a: [2, 2] },
  { id: 'E', de: [9, 4], a: [12, 7] },
  { id: 'F', de: [12, 7], a: [15, 4] },
  { id: 'G', de: [15, 4], a: [12, 1] },
  { id: 'H', de: [12, 1], a: [9, 4] },
];
export const QUIENES: readonly Quien[] = ['A', 'B', 'C', 'D', 'E', 'E2', 'F', 'F2', 'G', 'H'];
export const letraDe = (quien: Quien): Letra => (quien === 'E2' ? 'E' : quien === 'F2' ? 'F' : quien);
/** El trozo de mapa que se dibuja. */
export const BORDES = { izquierda: -1.1, derecha: 17.1, abajo: -0.9, arriba: 8.1 } as const;
const TODO: readonly Punto[] = [
  [BORDES.izquierda, BORDES.abajo],
  [BORDES.derecha, BORDES.abajo],
  [BORDES.derecha, BORDES.arriba],
  [BORDES.izquierda, BORDES.arriba],
];

const redondo = (n: number): number => Math.round(n * 1e9) / 1e9;

/** Positivo si está delante de la pared, negativo si está detrás y 0 si está en su misma recta. */
export const lado = ({ de, a }: Pared, q: Punto): number =>
  redondo((a[0] - de[0]) * (q[1] - de[1]) - (a[1] - de[1]) * (q[0] - de[0]));

const entre = (de: Punto, a: Punto, t: number): Punto => [
  redondo(de[0] + t * (a[0] - de[0])),
  redondo(de[1] + t * (a[1] - de[1])),
];

/* — El árbol —————————————————————————————————————————————————————————————————————————————————————————————————— */

export interface Nodo {
  readonly pared: Pared;
  readonly delante: Nodo | null;
  readonly detras: Nodo | null;
}
export interface Reparto {
  readonly delante: readonly Pared[];
  readonly detras: readonly Pared[];
  readonly partidas: readonly Quien[];
}

const deDelante = (id: Quien): Quien => {
  if (id === 'E' || id === 'F') return `${id}2`;
  throw new RangeError(`No hay nombre para el otro trozo de ${id}`);
};

/**
 * Manda cada pared a su lado de la recta de corte. La que la cruza se parte en dos o, si no se quiere partir ninguna, se queda
 * entera en el lado en el que tiene más.
 */
export function repartir(corte: Pared, paredes: readonly Pared[], parte = true): Reparto {
  const delante: Pared[] = [];
  const detras: Pared[] = [];
  const partidas: Quien[] = [];
  for (const pared of paredes) {
    const [uno, otro] = [lado(corte, pared.de), lado(corte, pared.a)];
    if (uno >= 0 && otro >= 0) delante.push(pared);
    else if (uno <= 0 && otro <= 0) detras.push(pared);
    else if (!parte) (uno + otro > 0 ? delante : detras).push(pared);
    else {
      const medio = entre(pared.de, pared.a, uno / (uno - otro));
      const [primero, segundo] = [
        { ...pared, a: medio },
        { ...pared, de: medio },
      ];
      delante.push({ ...(uno > 0 ? primero : segundo), id: deDelante(pared.id) });
      detras.push(uno > 0 ? segundo : primero);
      partidas.push(pared.id);
    }
  }
  return { delante, detras, partidas };
}

/** Corta siempre por la primera de la lista. */
export function construir(paredes: readonly Pared[], parte = true): Nodo | null {
  const [pared, ...resto] = paredes;
  if (pared === undefined) return null;
  const { delante, detras } = repartir(pared, resto, parte);
  return { pared, delante: construir(delante, parte), detras: construir(detras, parte) };
}

export interface Sitio {
  readonly nodo: Nodo;
  /** Por dónde se baja hasta él. */
  readonly camino: readonly (readonly [Pared, Lado])[];
}
/** Lo que le llega a un nodo, después de los cortes de encima, y cómo lo reparte. */
export function repartoDe(lista: readonly Pared[], { nodo, camino }: Sitio): Reparto {
  const menos = (paredes: readonly Pared[], una: Pared): readonly Pared[] =>
    paredes.filter(({ id }) => id !== una.id);
  const llegan = camino.reduce((paredes, [corte, que]) => repartir(corte, menos(paredes, corte))[que], lista);
  return repartir(nodo.pared, menos(llegan, nodo.pared));
}

/** Todos los nodos, cada uno con su camino. La raíz va primero. */
export function sitiosDe(nodo: Nodo | null, camino: Sitio['camino'] = []): readonly Sitio[] {
  if (nodo === null) return [];
  const { pared, delante, detras } = nodo;
  return [
    { nodo, camino },
    ...sitiosDe(delante, [...camino, [pared, 'delante']]),
    ...sitiosDe(detras, [...camino, [pared, 'detras']]),
  ];
}
export const nodosDe = (arbol: Nodo | null): readonly Quien[] =>
  sitiosDe(arbol).map(({ nodo }) => nodo.pared.id);

/** Lo que queda de un trozo de suelo a un lado de la recta de una pared. */
export function recortar(suelo: readonly Punto[], corte: Pared, que: Lado): readonly Punto[] {
  const signo = que === 'delante' ? 1 : -1;
  return suelo.flatMap((punto, i): readonly Punto[] => {
    const siguiente = suelo[(i + 1) % suelo.length] ?? punto;
    const [aqui, alli] = [signo * lado(corte, punto), signo * lado(corte, siguiente)];
    const cruza = (aqui > 0 && alli < 0) || (aqui < 0 && alli > 0);
    return [...(aqui >= 0 ? [punto] : []), ...(cruza ? [entre(punto, siguiente, aqui / (aqui - alli))] : [])];
  });
}

/** El trozo de mapa que le toca cortar a un nodo: lo que queda después de todos los cortes de encima. */
export const regionDe = (arbol: Nodo | null, quien: Quien): readonly Punto[] =>
  (sitiosDe(arbol).find(({ nodo }) => nodo.pared.id === quien)?.camino ?? []).reduce<readonly Punto[]>(
    (suelo, [corte, que]) => recortar(suelo, corte, que),
    TODO,
  );

/* — El recorrido —————————————————————————————————————————————————————————————————————————————————————————————— */

export type Suceso =
  | { readonly que: 'mira'; readonly quien: Quien; readonly da: number }
  | { readonly que: 'sale'; readonly quien: Quien };

/** De la más cercana a la más lejana, o al revés. Con un 0 hace lo mismo que con un número negativo, como el programa. */
export function recorrer(
  nodo: Nodo | null,
  ojo: Punto,
  empieza: 'cerca' | 'lejos' = 'cerca',
): readonly Suceso[] {
  if (nodo === null) return [];
  const quien = nodo.pared.id;
  const da = lado(nodo.pared, ojo);
  const [suyo, otro] = da > 0 ? [nodo.delante, nodo.detras] : [nodo.detras, nodo.delante];
  const [antes, despues] = empieza === 'cerca' ? [suyo, otro] : [otro, suyo];
  return [
    { que: 'mira', quien, da },
    ...recorrer(antes, ojo, empieza),
    { que: 'sale', quien },
    ...recorrer(despues, ojo, empieza),
  ];
}

/* — La imagen ————————————————————————————————————————————————————————————————————————————————————————————————— */

/** Columnas de la imagen, y lo que abarca, en grados. */
export const COLUMNAS = 320;
export const ABARCA = 60;
/** Lo que se ve por encima y por debajo del horizonte, en filas. */
export const MEDIA_IMAGEN = 56;
/** La mitad de lo que mide una pared de alto, en unidades del mapa. */
const MEDIA_PARED = 0.5;
const DISTANCIA = COLUMNAS / 2 / Math.tan((ABARCA / 2) * (Math.PI / 180));

export interface Mirada {
  readonly ojo: Punto;
  /** Hacia dónde se mira, en grados: 0 es hacia la derecha del mapa y 90, hacia arriba. */
  readonly hacia: number;
}

/** Lo que ha pintado una pared: de qué columna a qué columna, y lo que mide media pared en cada punta, en filas. */
export interface Mancha {
  readonly quien: Quien;
  readonly desde: number;
  readonly hasta: number;
  readonly altos: readonly [number, number];
}

/** Qué columnas ocupa una pared, haya lo que haya delante. `null` si no cae en la imagen. */
export function proyectar({ id, de, a }: Pared, { ojo, hacia }: Mirada): Mancha | null {
  const [cos, sen] = [Math.cos((hacia * Math.PI) / 180), Math.sin((hacia * Math.PI) / 180)];
  const visto = ([x, y]: Punto): { x: number; z: number } => {
    const [dx, dy] = [x - ojo[0], y - ojo[1]];
    return { x: dx * sen - dy * cos, z: dx * cos + dy * sen };
  };
  const CERCA = 0.05;
  let [uno, otro] = [visto(de), visto(a)];
  if (uno.z < CERCA && otro.z < CERCA) return null;
  // La punta que queda a la espalda se corta a un paso del ojo.
  const traer = (p: typeof uno, q: typeof uno): typeof uno => {
    const t = (CERCA - p.z) / (q.z - p.z);
    return { x: p.x + t * (q.x - p.x), z: CERCA };
  };
  if (uno.z < CERCA) uno = traer(uno, otro);
  if (otro.z < CERCA) otro = traer(otro, uno);
  const [izquierda, derecha] = [uno, otro]
    .map(({ x, z }) => ({ columna: COLUMNAS / 2 + (DISTANCIA * x) / z, alto: (DISTANCIA * MEDIA_PARED) / z }))
    .toSorted((p, q) => p.columna - q.columna);
  if (izquierda === undefined || derecha === undefined) return null;
  // Una columna es de la pared si cae en ella su centro.
  const desde = Math.max(0, Math.ceil(izquierda.columna - 0.5));
  const hasta = Math.min(COLUMNAS, Math.ceil(derecha.columna - 0.5));
  if (desde >= hasta) return null;
  const altoEn = (columna: number): number =>
    izquierda.alto +
    ((columna - izquierda.columna) / (derecha.columna - izquierda.columna)) * (derecha.alto - izquierda.alto);
  return { quien: id, desde, hasta, altos: [altoEn(desde), altoEn(hasta)] };
}

const altoDe = ({ desde, hasta, altos: [uno, otro] }: Mancha, columna: number): number =>
  uno + ((columna - desde) / (hasta - desde)) * (otro - uno);

/** Los trozos seguidos de una mancha que caen en columnas libres. */
function enLoLibre(mancha: Mancha, ocupadas: ReadonlySet<number>): readonly Mancha[] {
  const trozos: { desde: number; hasta: number }[] = [];
  for (let columna = mancha.desde; columna < mancha.hasta; columna += 1) {
    if (ocupadas.has(columna)) continue;
    const ultimo = trozos.at(-1);
    if (ultimo?.hasta === columna) ultimo.hasta = columna + 1;
    else trozos.push({ desde: columna, hasta: columna + 1 });
  }
  return trozos.map(({ desde, hasta }) => ({
    ...mancha,
    desde,
    hasta,
    altos: [altoDe(mancha, desde), altoDe(mancha, hasta)],
  }));
}

/** `encima`: cada pared tapa lo que hubiera. `en-lo-libre`: solo pinta las columnas en las que aún no hay nada. */
export type Modo = 'encima' | 'en-lo-libre';

export function pintar(paredes: readonly Pared[], desde: Mirada, modo: Modo): readonly Mancha[] {
  const ocupadas = new Set<number>();
  return paredes.flatMap((pared) => {
    const entera = proyectar(pared, desde);
    if (entera === null) return [];
    const pintada = modo === 'encima' ? [entera] : enLoLibre(entera, ocupadas);
    for (const uno of pintada) for (let c = uno.desde; c < uno.hasta; c += 1) ocupadas.add(c);
    return pintada;
  });
}
export const columnasDe = (manchas: readonly Mancha[]): number =>
  manchas.reduce((suma, { desde, hasta }) => suma + hasta - desde, 0);

/* — Un rayo ——————————————————————————————————————————————————————————————————————————————————————————————————— */

export interface Golpe {
  readonly quien: Quien;
  readonly a: number;
  readonly en: Punto;
}
/** Con qué paredes se encuentra un rayo que sale del ojo hacia un punto, y a cuánto. */
export function golpesDe(paredes: readonly Pared[], ojo: Punto, hacia: Punto): readonly Golpe[] {
  const largo = Math.hypot(hacia[0] - ojo[0], hacia[1] - ojo[1]);
  const d: Punto = [(hacia[0] - ojo[0]) / largo, (hacia[1] - ojo[1]) / largo];
  return paredes
    .flatMap(({ id, de, a }): readonly Golpe[] => {
      const [sx, sy] = [a[0] - de[0], a[1] - de[1]];
      const det = d[0] * sy - d[1] * sx;
      if (Math.abs(det) < 1e-12) return [];
      const [ox, oy] = [de[0] - ojo[0], de[1] - ojo[1]];
      const [t, u] = [(ox * sy - oy * sx) / det, (ox * d[1] - oy * d[0]) / det];
      return t > 0 && u >= 0 && u <= 1
        ? [{ quien: id, a: t, en: [ojo[0] + t * d[0], ojo[1] + t * d[1]] }]
        : [];
    })
    .toSorted((uno, otro) => uno.a - otro.a);
}

/* — Un estado ————————————————————————————————————————————————————————————————————————————————————————————————— */

/** Lo que ha llegado a un lado de un nodo y todavía no tiene el suyo. */
export interface Monton {
  readonly de: Quien;
  readonly lado: Lado;
  readonly paredes: readonly Quien[];
}

export interface Estado extends Mirada {
  /** Las paredes tal como están en el mapa, ya partidas si el árbol las ha partido. */
  readonly paredes: readonly Pared[];
  /** Si E y F ya son dos trozos cada una. */
  readonly partidas: readonly Letra[];
  readonly arbol: Nodo | null;
  /** Los nodos que ya están puestos en el árbol. */
  readonly puestos: readonly Quien[];
  readonly montones: readonly Monton[];
  /** La pared por cuya recta se está cortando o mirando, si hay alguna. */
  readonly corte: Quien | null;
  /** Lo que ha dado la cuenta en cada nodo al que se ha llegado. */
  readonly cuentas: ReadonlyMap<Quien, number>;
  readonly salida: readonly Quien[];
  /** Por dónde se empieza a contar lo que sale. */
  readonly orden: 'cerca' | 'lejos' | 'lista';
  /** Las que están levantadas en el mapa. */
  readonly levantadas: readonly Quien[];
  /** Los nodos a los que ya no hace falta ir. */
  readonly saltados: readonly Quien[];
  readonly manchas: readonly Mancha[];
  /** Las que dan la espalda al ojo se pintan también. */
  readonly espaldas: boolean;
  /** Lo que pone en la tira de la cuenta, en uno o en dos renglones. */
  readonly tira: readonly string[];
  /** Hasta dónde llega el rayo, si hay uno, y en qué paredes ha dado ya. */
  readonly rayo: { readonly hacia: Punto; readonly llega: number } | null;
  /** Las cuentas de las puntas de E, y el sitio por el que se parte. */
  readonly signos: boolean;
  readonly alfiler: boolean;
  /** El trozo de mapa en el que ha caído el ojo, si se ha buscado. */
  readonly hueco: { readonly de: Quien; readonly lado: Lado } | null;
  /** De qué se está hablando: una pieza, o una pared con su nodo. */
  readonly luces: readonly (Pieza | Quien)[];
}

const numero = (n: number): string => String(redondo(n)).replace('-', '−').replace('.', ',');
const factor = (n: number): string => (n < 0 ? `(${numero(n)})` : numero(n));
/** La cuenta del lado, con los números de esa pared y ese punto. */
export function cuentaDe(pared: Pared, q: Punto): string {
  const { de, a } = pared;
  const [ancho, alto] = [redondo(a[0] - de[0]), redondo(a[1] - de[1])];
  const [dx, dy] = [redondo(q[0] - de[0]), redondo(q[1] - de[1])];
  return `${factor(ancho)} × ${factor(dy)} − ${factor(alto)} × ${factor(dx)} = ${numero(lado(pared, q))}`;
}
const dondeCae = (quien: Quien, da: number): string =>
  da > 0
    ? `El ojo está delante de ${letraDe(quien)}`
    : da < 0
      ? `El ojo está detrás de ${letraDe(quien)}`
      : `El ojo está en la recta de ${letraDe(quien)}`;

const buscar = (paredes: readonly Pared[], quien: Quien): Pared => {
  const pared = paredes.find(({ id }) => id === quien);
  if (pared === undefined) throw new RangeError(`No hay ninguna pared ${quien}`);
  return pared;
};
/** Las paredes de un árbol, con los trozos que haya hecho. */
const paredesDe = (arbol: Nodo | null): readonly Pared[] => sitiosDe(arbol).map(({ nodo }) => nodo.pared);

interface Marcha {
  readonly mirada: Mirada;
  readonly arbol: Nodo | null;
  readonly empieza?: 'cerca' | 'lejos';
  readonly modo?: Modo;
  readonly espaldas?: boolean;
  /** Dónde se para: al hacer la cuenta de una pared o al sacarla. Sin él, llega al final. */
  readonly hasta?: readonly [Suceso['que'], Quien] | 'antes-de-empezar';
}

/** El recorrido, parado en un momento. */
function enMarcha({
  mirada,
  arbol,
  empieza = 'cerca',
  modo = 'en-lo-libre',
  espaldas = false,
  hasta,
}: Marcha): Estado {
  const todos = recorrer(arbol, mirada.ojo, empieza);
  const alto =
    hasta === undefined
      ? todos.length
      : hasta === 'antes-de-empezar'
        ? 0
        : todos.findIndex(({ que, quien }) => que === hasta[0] && quien === hasta[1]) + 1;
  if (hasta !== undefined && hasta !== 'antes-de-empezar' && alto === 0)
    throw new RangeError(`El recorrido no pasa por ${hasta.join(' ')}`);
  const hechos = todos.slice(0, alto);
  const paredes = paredesDe(arbol);
  const miradas = hechos.flatMap((uno) => (uno.que === 'mira' ? [uno] : []));
  const salida = hechos.flatMap((uno) => (uno.que === 'sale' ? [uno.quien] : []));
  const corte = hechos.at(-1)?.quien ?? null;
  const cuentas = new Map(miradas.map(({ quien, da }) => [quien, da]));
  const da = corte === null ? undefined : cuentas.get(corte);
  return {
    ...mirada,
    paredes,
    partidas: paredes.flatMap(({ id }) => (id === 'E2' || id === 'F2' ? [letraDe(id)] : [])),
    arbol,
    puestos: paredes.map(({ id }) => id),
    montones: [],
    corte,
    cuentas,
    salida,
    orden: empieza,
    levantadas: salida,
    saltados: [],
    manchas: pintar(
      salida
        .map((quien) => buscar(paredes, quien))
        .filter((pared) => espaldas || lado(pared, mirada.ojo) > 0),
      mirada,
      modo,
    ),
    espaldas,
    tira:
      corte === null || da === undefined
        ? []
        : [cuentaDe(buscar(paredes, corte), mirada.ojo), dondeCae(corte, da)],
    rayo: null,
    signos: false,
    alfiler: false,
    hueco: null,
    luces: [],
  };
}

/** Otra pared con su cuenta a la vista, sin mover lo demás. */
const mirando = (estado: Estado, quien: Quien): Estado => ({
  ...estado,
  corte: quien,
  tira: [
    cuentaDe(buscar(estado.paredes, quien), estado.ojo),
    dondeCae(quien, lado(buscar(estado.paredes, quien), estado.ojo)),
  ],
});
const con = (estado: Estado, ...luces: Estado['luces']): Estado => ({ ...estado, luces });

/** El árbol del capítulo, el que empieza por E y el que se hace cuando la A ha cambiado de sitio. */
export const DE_LA_LISTA = construir(PAREDES);
const EMPEZANDO_POR_E = [buscar(PAREDES, 'E'), ...PAREDES.filter(({ id }) => id !== 'E')];
export const POR_LA_E = construir(EMPEZANDO_POR_E);
const A_CORRIDA: Pared = { id: 'A', de: [8, 2], a: [8, 6] };
const CON_LA_A_CORRIDA = PAREDES.map((pared) => (pared.id === 'A' ? A_CORRIDA : pared));
export const REHECHO = construir(CON_LA_A_CORRIDA);
/** El que saldría sin partir ninguna pared, que no siempre da bien el orden. */
export const SIN_PARTIR = construir(PAREDES, false);

const ESQUINA: Mirada = { ojo: [0, 0], hacia: 38 };
const AL_OTRO_LADO: Mirada = { ojo: [16, 5], hacia: 185 };
/** Por encima de la recta de B, con la punta del rombo en medio. */
const TRAS_LA_PUNTA: Mirada = { ojo: [16, 7], hacia: 185 };
const DENTRO: Mirada = { ojo: [4, 4], hacia: 0 };

const completo = enMarcha({ mirada: ESQUINA, arbol: DE_LA_LISTA });
/** Como se imprime: con todo hecho, y la cuenta de B a la vista. */
export const REPOSO: Estado = mirando(completo, 'B');

/* — Los casos ————————————————————————————————————————————————————————————————————————————————————————————————— */

const desdeLaEsquina = (hasta: Marcha['hasta']): Estado =>
  enMarcha({ mirada: ESQUINA, arbol: DE_LA_LISTA, ...(hasta !== undefined && { hasta }) });

/** Sin árbol: las paredes salen en el orden en que están escritas, y cada una se pinta encima de lo que haya. */
function sinArbol(cuantas: number): Estado {
  const salida = PAREDES.slice(0, cuantas);
  return {
    ...completo,
    paredes: paredesDe(DE_LA_LISTA),
    partidas: [],
    puestos: [],
    corte: null,
    cuentas: new Map(),
    salida: salida.map(({ id }) => id),
    orden: 'lista',
    levantadas: salida.flatMap(({ id }): readonly Quien[] =>
      id === 'E' || id === 'F' ? [id, deDelante(id)] : [id],
    ),
    manchas: pintar(
      salida.filter((pared) => lado(pared, ESQUINA.ojo) > 0),
      ESQUINA,
      'encima',
    ),
    tira: [],
  };
}

const vacio: Estado = {
  ...completo,
  partidas: [],
  puestos: [],
  corte: null,
  cuentas: new Map(),
  salida: [],
  levantadas: [],
  manchas: [],
  tira: [],
};
const partidasDe = (arbol: Nodo | null): readonly Letra[] =>
  nodosDe(arbol).flatMap((id) => (id === 'E2' || id === 'F2' ? [letraDe(id)] : []));
/** Lo que hay a cada lado de los nodos puestos esperando a tener el suyo. */
const montonesDe = (
  lista: readonly Pared[],
  arbol: Nodo | null,
  puestos: readonly Quien[],
): readonly Monton[] =>
  sitiosDe(arbol)
    .filter(({ nodo }) => puestos.includes(nodo.pared.id))
    .flatMap((sitio) => {
      const reparto = repartoDe(lista, sitio);
      return (['delante', 'detras'] as const).flatMap((que): readonly Monton[] => {
        const hijo = sitio.nodo[que];
        return hijo === null || puestos.includes(hijo.pared.id)
          ? []
          : [{ de: sitio.nodo.pared.id, lado: que, paredes: reparto[que].map(({ id }) => id) }];
      });
    });
/** Cómo va el árbol cuando ya están puestos unos nodos, y cómo reparte lo que le llega el último que corta. */
function haciendo(
  lista: readonly Pared[],
  arbol: Nodo | null,
  puestos: readonly Quien[],
  corte: Quien,
): Estado {
  const sitio = sitiosDe(arbol).find(({ nodo }) => nodo.pared.id === corte);
  if (sitio === undefined) throw new RangeError(`En ese árbol no está ${corte}`);
  const { delante, detras, partidas } = repartoDe(lista, sitio);
  return {
    ...vacio,
    arbol,
    paredes: paredesDe(arbol),
    puestos,
    montones: montonesDe(lista, arbol, puestos),
    levantadas: puestos,
    corte,
    partidas: puestos.includes('B') ? partidasDe(arbol) : [],
    tira: [
      `Delante, ${String(delante.length)}. Detrás, ${String(detras.length)}`,
      partidas.length === 0
        ? `La recta de ${letraDe(corte)} no parte ninguna`
        : `La recta de ${letraDe(corte)} parte ${partidas.join(' y ')}`,
    ],
  };
}

/** El reparto de B, que mira las paredes en el orden de la lista: cuando le toca a E, C y D ya están detrás. */
function repartiendo(
  delante: readonly Quien[],
  detras: readonly Quien[],
  tira: readonly string[],
  mas: Partial<Estado> = {},
): Estado {
  return {
    ...haciendo(PAREDES, DE_LA_LISTA, ['A', 'B'], 'B'),
    partidas: [],
    levantadas: QUIENES,
    montones: [
      { de: 'B', lado: 'delante', paredes: delante },
      { de: 'B', lado: 'detras', paredes: detras },
    ],
    tira,
    ...mas,
  };
}

const UN_RAYO: Punto = [11.5, 6.5];
/** Otro, que no llega a cruzar la recta de B dentro del mapa. */
const OTRO_RAYO: Punto = [
  redondo(17 * Math.cos((20 * Math.PI) / 180)),
  redondo(17 * Math.sin((20 * Math.PI) / 180)),
];
const lanzado = (hacia: Punto, llega: number, tira: readonly string[]): Estado => ({
  ...REPOSO,
  rayo: { hacia, llega },
  tira,
});
const distancias = (golpes: readonly Golpe[]): string =>
  golpes.map(({ quien, a }) => `${letraDe(quien)} ${a.toFixed(1).replace('.', ',')}`).join('  ');
const DEL_RAYO = golpesDe(completo.paredes, ESQUINA.ojo, UN_RAYO);
const DEL_OTRO = golpesDe(completo.paredes, ESQUINA.ojo, OTRO_RAYO);

const alReves = (hasta: Marcha['hasta']): Estado =>
  enMarcha({
    mirada: ESQUINA,
    arbol: DE_LA_LISTA,
    empieza: 'lejos',
    modo: 'encima',
    ...(hasta !== undefined && { hasta }),
  });

const buscando = (hasta: Quien): Estado => ({
  ...enMarcha({ mirada: { ojo: [8, 4], hacia: 0 }, arbol: DE_LA_LISTA, hasta: ['mira', hasta] }),
  salida: [],
  manchas: [],
  levantadas: QUIENES,
});

/** De izquierda a derecha por debajo del rombo, cruzando la recta de G. */
const andandoPorAbajo = (x: number): Estado =>
  mirando(enMarcha({ mirada: { ojo: [x, 0], hacia: 65 }, arbol: DE_LA_LISTA }), 'G');

const llena = desdeLaEsquina(['sale', 'H']);
/** El árbol viejo, con la A en otro sitio: el nodo tiene la pared nueva y las ramas siguen como estaban. */
const VIEJO: Nodo | null = DE_LA_LISTA === null ? null : { ...DE_LA_LISTA, pared: A_CORRIDA };
const CON_LA_A_LEJOS = (hasta: Marcha['hasta']): Estado =>
  enMarcha({ mirada: ESQUINA, arbol: VIEJO, ...(hasta !== undefined && { hasta }) });

/** Un rayo que pasa por la punta del rombo antes de llegar a B. */
const POR_LA_PUNTA: Punto = [4, 6];
const enteras = (hasta: Marcha['hasta']): Estado =>
  enMarcha({ mirada: TRAS_LA_PUNTA, arbol: SIN_PARTIR, ...(hasta !== undefined && { hasta }) });

/** Metido en la columna derecha, que da la espalda con sus cuatro paredes. */
const DESDE_DENTRO: Estado = {
  ...enMarcha({ mirada: DENTRO, arbol: DE_LA_LISTA }),
  corte: null,
  tira: ['A −8   B −8   C −8   D −8', 'El ojo está detrás de las cuatro'],
};

const CON_ESPALDAS = enMarcha({
  mirada: ESQUINA,
  arbol: DE_LA_LISTA,
  empieza: 'lejos',
  modo: 'encima',
  espaldas: true,
});

export const CASOS = {
  'en-el-orden-de-la-lista': [
    con(sinArbol(1), 'A'),
    con(sinArbol(4), 'D'),
    con(sinArbol(5), 'E'),
    con(sinArbol(8), 'H'),
    con(REPOSO, 'pantalla'),
  ],
  'un-rayo': [
    con(lanzado(UN_RAYO, 3.4, []), 'ojo'),
    con(lanzado(UN_RAYO, 8, [distancias(DEL_RAYO.slice(0, 2))]), 'derecha', 'cuenta'),
    con(
      lanzado(UN_RAYO, 12.7, [distancias(DEL_RAYO.slice(0, 2)), 'Cruza la recta de B a 12,2']),
      'corte',
      'cuenta',
    ),
    con(lanzado(UN_RAYO, 14.1, [distancias(DEL_RAYO), 'E y F, al otro lado']), 'torcida', 'cuenta'),
    con(lanzado(OTRO_RAYO, 17, [distancias(DEL_OTRO), 'Este no llega a cruzarla']), 'detras', 'cuenta'),
  ],
  construir: [
    con({ ...vacio, tira: ['Ocho paredes en una lista', 'A, B, C, D, E, F, G, H'] }, 'mapa'),
    con(haciendo(PAREDES, DE_LA_LISTA, ['A'], 'A'), 'raiz', 'corte'),
    con(haciendo(PAREDES, DE_LA_LISTA, ['A', 'B'], 'B'), 'nodo-b', 'corte', 'cuenta'),
    con(haciendo(PAREDES, DE_LA_LISTA, ['A', 'B', 'E2', 'F2'], 'E2'), 'delante'),
    con(haciendo(PAREDES, DE_LA_LISTA, ['A', 'B', 'E2', 'F2', 'C', 'D'], 'C'), 'detras', 'corte'),
    con(haciendo(PAREDES, DE_LA_LISTA, nodosDe(DE_LA_LISTA), 'E'), 'arbol'),
  ],
  'partir-la-e': [
    con(
      {
        ...haciendo(PAREDES, DE_LA_LISTA, ['A'], 'A'),
        levantadas: QUIENES,
        tira: ['Detrás de A hay siete', 'B, C, D, E, F, G y H'],
      },
      'detras',
    ),
    con(
      repartiendo([], ['C', 'D'], ['(9, 4) da −8, y (12, 7), 4', 'Una punta a cada lado'], {
        signos: true,
      }),
      'cuenta',
    ),
    con(
      repartiendo([], ['C', 'D'], ['−8 ÷ (−8 − 4) = 2/3', 'A dos tercios de E está (11, 6)'], {
        signos: true,
        alfiler: true,
        partidas: ['E'],
      }),
      'pared-e',
    ),
    con(
      repartiendo(['E2'], ['C', 'D', 'E'], ['De (11, 6) a (12, 7), delante', 'De (9, 4) a (11, 6), detrás'], {
        partidas: ['E'],
      }),
      'pared-e',
    ),
    con(
      repartiendo(
        ['E2', 'F2'],
        ['C', 'D', 'E', 'F', 'G', 'H'],
        ['Delante, 2. Detrás, 6', 'De seis paredes han salido ocho'],
        { partidas: ['E', 'F'] },
      ),
      'detras',
    ),
  ],
  'sin-partirla': [
    con(
      {
        ...enteras('antes-de-empezar'),
        levantadas: QUIENES,
        corte: 'B',
        tira: ['E y F, enteras, detrás de B', 'Ocho nodos, y ninguna partida'],
      },
      'E',
      'F',
    ),
    con(
      {
        ...enteras('antes-de-empezar'),
        levantadas: QUIENES,
        corte: 'B',
        rayo: { hacia: POR_LA_PUNTA, llega: 12.5 },
        tira: [distancias(golpesDe(PAREDES, TRAS_LA_PUNTA.ojo, POR_LA_PUNTA)), 'B es la última que toca'],
      },
      'ojo',
      'cuenta',
    ),
    con(mirando(enteras(undefined), 'B'), 'B', 'F'),
  ],
  'desde-la-esquina': [
    con(desdeLaEsquina('antes-de-empezar'), 'ojo'),
    con(desdeLaEsquina(['sale', 'A']), 'A', 'cuenta'),
    con(desdeLaEsquina(['mira', 'B']), 'nodo-b', 'cuenta'),
    con(desdeLaEsquina(['sale', 'C']), 'D', 'C'),
    con(desdeLaEsquina(['sale', 'E']), 'E'),
    con(desdeLaEsquina(['sale', 'F']), 'H', 'G', 'F'),
    con(desdeLaEsquina(['sale', 'B']), 'corte', 'B'),
    con(REPOSO, 'E2', 'F2'),
  ],
  'desde-el-otro-lado': [
    con(enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA, hasta: 'antes-de-empezar' }), 'ojo'),
    con(enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA, hasta: ['mira', 'A'] }), 'raiz', 'cuenta'),
    con(enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA, hasta: ['sale', 'F'] }), 'F'),
    con(enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA, hasta: ['sale', 'E'] }), 'H', 'G', 'E'),
    con(enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA, hasta: ['sale', 'B'] }), 'C', 'D', 'B'),
    con(enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA }), 'F2', 'E2', 'A'),
  ],
  'justo-en-la-recta': [
    con(andandoPorAbajo(10), 'ojo', 'cuenta'),
    con(andandoPorAbajo(11), 'cuenta'),
    con(andandoPorAbajo(12), 'G'),
  ],
  'cruzar-una-recta': [
    con(mirando(enMarcha({ mirada: { ojo: [0, 5], hacia: -25 }, arbol: DE_LA_LISTA }), 'B'), 'ojo', 'cuenta'),
    con(
      enMarcha({ mirada: { ojo: [0, 7], hacia: -25 }, arbol: DE_LA_LISTA, hasta: ['mira', 'B'] }),
      'corte',
      'cuenta',
    ),
    con(mirando(enMarcha({ mirada: { ojo: [0, 7], hacia: -25 }, arbol: DE_LA_LISTA }), 'B'), 'salida'),
  ],
  'girar-la-cabeza': [
    con(mirando(enMarcha({ mirada: { ojo: [0, 0], hacia: 65 }, arbol: DE_LA_LISTA }), 'B'), 'pantalla'),
    con(mirando(enMarcha({ mirada: { ojo: [0, 0], hacia: 218 }, arbol: DE_LA_LISTA }), 'B'), 'pantalla'),
    con(REPOSO, 'salida'),
  ],
  'dan-la-espalda': [
    con(CON_ESPALDAS, 'pantalla'),
    con(mirando({ ...CON_ESPALDAS, espaldas: false }, 'C'), 'cuenta', 'cara'),
    con(alReves(undefined), 'pantalla'),
    con(
      enMarcha({ mirada: AL_OTRO_LADO, arbol: DE_LA_LISTA, empieza: 'lejos', modo: 'encima' }),
      'ojo',
      'cara',
    ),
  ],
  'dentro-de-la-columna': [
    con({ ...DESDE_DENTRO, manchas: [] }, 'ojo', 'cuenta'),
    con(DESDE_DENTRO, 'pantalla', 'cuenta'),
  ],
  'del-pintor': [
    con(alReves(['sale', 'E2']), 'F2', 'E2'),
    con(alReves(['sale', 'H']), 'H'),
    con(alReves(['sale', 'E']), 'E'),
    con(alReves(['sale', 'D']), 'D'),
    con(alReves(undefined), 'A'),
  ],
  'de-cerca-a-lejos': [
    con(desdeLaEsquina(['sale', 'A']), 'A'),
    con(desdeLaEsquina(['sale', 'D']), 'D'),
    con(desdeLaEsquina(['sale', 'E']), 'E'),
    con(llena, 'H'),
    con({ ...llena, saltados: ['E2', 'F2'] }, 'delante'),
  ],
  'empezar-por-e': [
    con(haciendo(EMPEZANDO_POR_E, POR_LA_E, ['E'], 'E'), 'corte', 'cuenta'),
    con(haciendo(EMPEZANDO_POR_E, POR_LA_E, ['E', 'A', 'B', 'C', 'D'], 'A'), 'delante'),
    con(haciendo(EMPEZANDO_POR_E, POR_LA_E, nodosDe(POR_LA_E), 'F'), 'detras', 'arbol'),
    con({ ...enMarcha({ mirada: ESQUINA, arbol: POR_LA_E }), manchas: [] }, 'salida'),
    con(enMarcha({ mirada: ESQUINA, arbol: POR_LA_E }), 'pantalla'),
  ],
  'una-pared-que-se-mueve': [
    con({ ...CON_LA_A_LEJOS('antes-de-empezar'), levantadas: QUIENES }, 'A'),
    con(CON_LA_A_LEJOS(['sale', 'A']), 'A', 'cuenta'),
    con(CON_LA_A_LEJOS(undefined), 'pantalla'),
    con(haciendo(CON_LA_A_CORRIDA, REHECHO, nodosDe(REHECHO), 'A'), 'arbol'),
    con(enMarcha({ mirada: ESQUINA, arbol: REHECHO }), 'pantalla', 'salida'),
  ],
  'buscar-el-sitio': [
    con(buscando('A'), 'raiz', 'cuenta'),
    con(buscando('B'), 'nodo-b', 'cuenta'),
    con(buscando('C'), 'C', 'cuenta'),
    con({ ...buscando('E'), hueco: { de: 'E', lado: 'delante' } }, 'vacio'),
  ],
} as const satisfies Readonly<Record<string, readonly Estado[]>>;
