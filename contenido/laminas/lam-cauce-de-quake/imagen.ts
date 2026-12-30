/**
 * Lo que se hace en cada imagen con lo que ya estaba calculado: buscar la hoja del ojo, recorrer el árbol, proyectar los
 * polígonos que quedan y repartir entre ellos las 200 líneas de la pantalla. Los pasos y su orden son los del código de
 * Quake; las funciones de las que salen se citan en `relatos.ts`.
 */
import { ALTO, OJOS, TEXELES, TOPE, hojasDe } from './nivel.ts';
import type { Arbol, Cara, Marco, Medida, Punto } from './nivel.ts';

export const PANTALLA = { ancho: 320, alto: 200 } as const;
const [MEDIO_X, MEDIO_Y] = [PANTALLA.ancho / 2, PANTALLA.alto / 2];
/** Con 90 grados de lado a lado, la pantalla está a media pantalla de distancia. */
const FOCO = MEDIO_X;

export interface Ojo {
  readonly en: Punto;
  /** Hacia dónde mira, en grados desde el norte y hacia el este. */
  readonly rumbo: number;
}

type V3 = readonly [x: number, y: number, z: number];

/** Ejes de quien mira, en el plano: hacia delante y hacia su derecha. */
export function ejesDe({ rumbo }: Ojo): { readonly delante: Punto; readonly derecha: Punto } {
  const a = (rumbo * Math.PI) / 180;
  const [s, c] = [Math.sin(a), Math.cos(a)];
  return { delante: [s, c], derecha: [c, -s] };
}

/** De un punto del nivel a lo que ve el ojo: a su derecha, por encima de él y hacia delante. */
export function desdeElOjo(ojo: Ojo, [x, y]: Punto, alto: number): V3 {
  const { delante, derecha } = ejesDe(ojo);
  const [dx, dy] = [x - ojo.en[0], y - ojo.en[1]];
  return [dx * derecha[0] + dy * derecha[1], alto - OJOS, dx * delante[0] + dy * delante[1]];
}

export type Pixel = readonly [u: number, v: number];
export const proyecta = ([x, y, z]: V3): Pixel => [MEDIO_X + (FOCO * x) / z, MEDIO_Y - (FOCO * y) / z];

/* — La pirámide ————————————————————————————————————————————————————————————————— */

/** Los cuatro planos de la pirámide, que pasan por el ojo. Dentro da positivo. */
const CAE = MEDIO_Y / FOCO;
const PLANOS: readonly ((p: V3) => number)[] = [
  ([x, , z]) => z + x,
  ([x, , z]) => z - x,
  ([, y, z]) => CAE * z - y,
  ([, y, z]) => CAE * z + y,
];

const entre = (a: V3, b: V3, t: number): V3 => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

/** Un polígono, sin lo que queda al otro lado de un plano. */
const recortado = (puntos: readonly V3[], plano: (p: V3) => number): readonly V3[] =>
  puntos.flatMap((a, i): readonly V3[] => {
    const b = puntos[(i + 1) % puntos.length] ?? a;
    const [da, db] = [plano(a), plano(b)];
    return [...(da >= 0 ? [a] : []), ...(da >= 0 !== db >= 0 ? [entre(a, b, da / (da - db))] : [])];
  });

/** Qué hace la pirámide con una caja: la deja fuera entera, la corta o la contiene. */
export type Prueba = 'fuera' | 'cortada' | 'dentro';
export function pruebaDeCaja(ojo: Ojo, [x0, y0, x1, y1]: Marco): Prueba {
  const esquinas = [0, ALTO].flatMap((alto) =>
    [
      [x0, y0],
      [x1, y0],
      [x1, y1],
      [x0, y1],
    ].map(([x = 0, y = 0]) => desdeElOjo(ojo, [x, y], alto)),
  );
  let cortada = false;
  for (const plano of PLANOS) {
    const dan = esquinas.map(plano);
    if (Math.max(...dan) <= 0) return 'fuera';
    if (Math.min(...dan) < 0) cortada = true;
  }
  return cortada ? 'cortada' : 'dentro';
}

/** Lo que ocupa un nodo: la caja que envuelve las hojas que cuelgan de él. */
export function cajaDe(arbol: Arbol): Marco | null {
  const marcos = hojasDe(arbol).map(({ marco }) => marco);
  if (marcos.length === 0) return null;
  const lado = (i: 0 | 1 | 2 | 3): readonly number[] => marcos.map((marco) => marco[i]);
  return [Math.min(...lado(0)), Math.min(...lado(1)), Math.max(...lado(2)), Math.max(...lado(3))];
}

/* — Recorrer el árbol ————————————————————————————————————————————————————————————— */

/** Cómo acaba un nodo o una hoja al recorrer el árbol. */
export type Suerte = 'mirada' | 'sin-marca' | 'fuera';

export interface EnLista {
  readonly id: string;
  /** Puntos en el nivel, con su altura. */
  readonly puntos: readonly (readonly [Punto, number])[];
  /** Cuanto menor, más cerca: los números se dan según se recorre el árbol. */
  readonly turno: number;
  readonly cara: Cara | null;
}

export interface Recorrido {
  readonly suertes: ReadonlyMap<Arbol, Suerte>;
  /** Las hojas a las que se llega, con el turno de cada una. */
  readonly hojas: ReadonlyMap<number, number>;
  readonly lista: readonly EnLista[];
  /** De cuántas caras se ha llegado a mirar algo: las que tocan una hoja mirada. */
  readonly miradas: ReadonlySet<string>;
}

const dePared = ({ id, eje, en, desde, hasta }: Cara, cara: Cara, turno: number): EnLista => {
  const [a, b]: readonly [Punto, Punto] =
    eje === 0
      ? [
          [en, desde],
          [en, hasta],
        ]
      : [
          [desde, en],
          [hasta, en],
        ];
  return {
    id,
    turno,
    cara,
    puntos: [
      [a, 0],
      [b, 0],
      [b, ALTO],
      [a, ALTO],
    ],
  };
};

const SUELO_Y_TECHO: Marco = [0, 0, 24, 28];
const plano = (id: string, alto: number, turno: number): EnLista => {
  const [x0, y0, x1, y1] = SUELO_Y_TECHO;
  return {
    id,
    turno,
    cara: null,
    puntos: [
      [[x0, y0], alto],
      [[x1, y0], alto],
      [[x1, y1], alto],
      [[x0, y1], alto],
    ],
  };
};

/** Las caras de las cosas que se mueven y se cortan con el árbol, como una puerta. Van con el turno de su hoja. */
export interface Movil {
  readonly cara: Cara;
  readonly hoja: number;
}

/**
 * De cerca a lejos. Al llegar a una hoja se apuntan sus caras, y al volver a un nodo entran en la lista las suyas que
 * estén apuntadas y miren hacia el ojo. Las ramas sin marcar o fuera de la pirámide se dejan sin mirar.
 */
export function recorrer(
  arbol: Arbol,
  ojo: Ojo,
  marcada: (hoja: number) => boolean,
  moviles: readonly Movil[] = [],
): Recorrido {
  const suertes = new Map<Arbol, Suerte>();
  const hojas = new Map<number, number>();
  const miradas = new Set<string>();
  const lista: EnLista[] = [];
  let turno = 0;
  const conMarca = (rama: Arbol): boolean => hojasDe(rama).some(({ numero }) => marcada(numero));
  const baja = (rama: Arbol): void => {
    const caja = cajaDe(rama);
    if (caja === null) return;
    if (!conMarca(rama)) return void suertes.set(rama, 'sin-marca');
    if (pruebaDeCaja(ojo, caja) === 'fuera') return void suertes.set(rama, 'fuera');
    suertes.set(rama, 'mirada');
    if (rama.clase === 'hoja') {
      turno += 1;
      hojas.set(rama.numero, turno);
      for (const id of rama.caras) miradas.add(id);
      for (const { cara, hoja } of moviles)
        if (hoja === rama.numero && miraAlOjo(cara, ojo)) lista.push(dePared(cara, cara, turno));
      return;
    }
    if (rama.clase === 'macizo') return;
    const { eje, en, hijos } = rama;
    const lado = ojo.en[eje] >= en ? 0 : 1;
    baja(hijos[lado]);
    turno += 1;
    for (const cara of rama.caras)
      if (miradas.has(cara.id) && miraAlOjo(cara, ojo)) lista.push(dePared(cara, cara, turno));
    baja(hijos[lado === 0 ? 1 : 0]);
  };
  baja(arbol);
  // El suelo y el techo son los dos primeros cortes, así que sus polígonos llegan los últimos.
  if (hojas.size > 0) lista.push(plano('techo', ALTO, turno + 1), plano('suelo', 0, turno + 2));
  return { suertes, hojas, lista, miradas };
}

const miraAlOjo = ({ eje, en, mira }: Cara, ojo: Ojo): boolean => (ojo.en[eje] - en) * mira > 0.01 / TEXELES;

/* — Proyectar —————————————————————————————————————————————————————————————————— */

export interface Poligono {
  readonly id: string;
  readonly turno: number;
  readonly cara: Cara | null;
  /** Lo que se ve de él en la pantalla, si estuviera solo. */
  readonly contorno: readonly Pixel[];
  /** 1/z en cualquier píxel: `uno + u·porU + v·porV`. En una superficie plana cambia a paso constante. */
  readonly cerca: readonly [uno: number, porU: number, porV: number];
  /** Lo más cerca que llega, que decide con qué tamaño de textura se pinta. */
  readonly masCerca: number;
}

/** El plano de 1/z que pasa por tres puntos vistos desde el ojo. */
function planoDe([a, b, c]: readonly V3[]): Poligono['cerca'] {
  if (a === undefined || b === undefined || c === undefined) return [0, 0, 0];
  const [p, q] = [
    [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
    [c[0] - a[0], c[1] - a[1], c[2] - a[2]],
  ] as const;
  const n: V3 = [p[1] * q[2] - p[2] * q[1], p[2] * q[0] - p[0] * q[2], p[0] * q[1] - p[1] * q[0]];
  const d = n[0] * a[0] + n[1] * a[1] + n[2] * a[2];
  const [porU, porV] = [n[0] / (FOCO * d), -n[1] / (FOCO * d)];
  return [n[2] / d - porU * MEDIO_X - porV * MEDIO_Y, porU, porV];
}

export const cercaEn = ({ cerca: [uno, porU, porV] }: Poligono, [u, v]: Pixel): number =>
  uno + porU * u + porV * v;

export function proyectados(lista: readonly EnLista[], ojo: Ojo): readonly Poligono[] {
  return lista.flatMap(({ id, turno, cara, puntos }): readonly Poligono[] => {
    const vistos = puntos.map(([p, alto]) => desdeElOjo(ojo, p, alto));
    const quedan = PLANOS.reduce(recortado, vistos);
    if (quedan.length < 3) return [];
    const contorno = quedan.map(proyecta);
    const [us, vs] = [contorno.map(([u]) => u), contorno.map(([, v]) => v)];
    if (Math.max(...us) - Math.min(...us) < 1e-6 || Math.max(...vs) - Math.min(...vs) < 1e-6) return [];
    return [
      {
        id,
        turno,
        cara,
        contorno,
        cerca: planoDe(vistos),
        masCerca: Math.max(...quedan.map(([, , z]) => 1 / z)),
      },
    ];
  });
}

const corto = (x: number): number => Math.round(x * 100) / 100;

/** Los lados que entran en la lista: los que no son horizontales, y el que comparten dos polígonos, una vez. */
export function aristasDe(poligonos: readonly Poligono[]): number {
  const vistas = new Set<string>();
  for (const { contorno } of poligonos)
    for (const [i, a] of contorno.entries()) {
      const b = contorno[(i + 1) % contorno.length] ?? a;
      if (Math.abs(a[1] - b[1]) < 0.5) continue;
      const [alta, baja] = a[1] < b[1] ? [a, b] : [b, a];
      vistas.add([...alta, ...baja].map(corto).join(' '));
    }
  return vistas.size;
}

/* — Repartir las líneas ————————————————————————————————————————————————————————————— */

export interface Tramo {
  readonly de: string;
  readonly v: number;
  readonly u: number;
  readonly cuantos: number;
}

/** Lo que ocupa un polígono en una línea, en píxeles enteros. */
export function ocupa({ contorno }: Poligono, v: number): readonly [number, number] | null {
  const y = v + 0.5;
  const cruces = contorno.flatMap((a, i) => {
    const b = contorno[(i + 1) % contorno.length] ?? a;
    return a[1] <= y !== b[1] <= y ? [a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])] : [];
  });
  if (cruces.length < 2) return null;
  // Al redondear, lo que se sale por la izquierda menos de medio píxel daría un cero negativo.
  const [desde, hasta] = [
    Math.max(0, Math.round(Math.min(...cruces))),
    Math.min(PANTALLA.ancho, Math.round(Math.max(...cruces))),
  ];
  return hasta > desde ? [desde, hasta] : null;
}

/** Un borde de la línea: dónde está, y qué polígono empieza o acaba en él. */
export interface Borde {
  readonly u: number;
  readonly quien: Poligono;
  readonly empieza: boolean;
}
export const bordesDe = (poligonos: readonly Poligono[], v: number): readonly Borde[] =>
  poligonos
    .flatMap((quien): readonly Borde[] => {
      const suyo = ocupa(quien, v);
      return suyo === null
        ? []
        : [
            { u: suyo[0], quien, empieza: true },
            { u: suyo[1], quien, empieza: false },
          ];
    })
    .toSorted((a, b) => a.u - b.u || Number(a.empieza) - Number(b.empieza));

/** Lo que sale cuando no hay ningún polígono: el color con el que se borra la pantalla. */
export const NADA = 'nada';

/**
 * Se barre la línea de borde en borde con los polígonos abiertos ordenados por su turno. Cada vez que cambia el primero,
 * el que lo era se queda con un tramo.
 */
export function barrer(
  poligonos: readonly Poligono[],
  v: number,
  hasta: number = PANTALLA.ancho,
): readonly Tramo[] {
  const abiertos: Poligono[] = [];
  const tramos: Tramo[] = [];
  let desde = 0;
  const cierra = (u: number): void => {
    if (u > desde) tramos.push({ de: abiertos[0]?.id ?? NADA, v, u: desde, cuantos: u - desde });
    desde = u;
  };
  for (const { u, quien, empieza } of bordesDe(poligonos, v)) {
    if (u > hasta) break;
    const primero = abiertos[0];
    if (empieza) {
      const sitio = abiertos.findIndex(({ turno }) => turno > quien.turno);
      if (primero === undefined || sitio === 0) cierra(u);
      abiertos.splice(sitio === -1 ? abiertos.length : sitio, 0, quien);
    } else {
      if (primero === quien) cierra(u);
      abiertos.splice(abiertos.indexOf(quien), 1);
    }
  }
  cierra(hasta);
  return tramos;
}

export const repartir = (poligonos: readonly Poligono[]): readonly Tramo[] =>
  Array.from({ length: PANTALLA.alto }, (_, v) => barrer(poligonos, v)).flat();

/** Lo que se escribiría pintándolos enteros, uno encima de otro. */
export const sinRepartir = (poligonos: readonly Poligono[]): number =>
  Array.from({ length: PANTALLA.alto }, (_, v) => v).reduce(
    (total, v) =>
      total +
      poligonos.reduce((suma, uno) => {
        const suyo = ocupa(uno, v);
        return suma + (suyo === null ? 0 : suyo[1] - suyo[0]);
      }, 0),
    0,
  );

/* — Lo que no está en el árbol —————————————————————————————————————————————————————— */

/** Media anchura y altura de un monstruo, en unidades del plano. */
export const MONSTRUO = { radio: 0.7, alto: 3.6 } as const;
/** Su silueta, en veces la media anchura y en veces la altura. */
const SILUETA: readonly Punto[] = [
  [-0.7, 0],
  [-0.5, 0.45],
  [-1, 0.48],
  [-0.9, 0.8],
  [-0.35, 0.85],
  [-0.35, 1],
  [-0.12, 0.94],
  [0.12, 0.94],
  [0.35, 1],
  [0.35, 0.85],
  [0.9, 0.8],
  [1, 0.48],
  [0.5, 0.45],
  [0.7, 0],
  [0.15, 0],
  [0, 0.3],
  [-0.15, 0],
];
export interface Figura {
  /** Su silueta en la pantalla, esté tapada o no. */
  readonly contorno: readonly Pixel[];
  readonly cerca: number;
}
/** Un monstruo, plano y de frente a quien mira. */
export function figuraDe(ojo: Ojo, en: Punto): Figura {
  const [x, , z] = desdeElOjo(ojo, en, 0);
  const { radio, alto } = MONSTRUO;
  return {
    cerca: 1 / z,
    contorno: SILUETA.map(([a, b]) => proyecta([x + a * radio, b * alto - OJOS, z])),
  };
}
/** Los trozos de una línea que caen dentro de un contorno, en píxeles enteros. */
export function dentroDe(contorno: readonly Pixel[], v: number): readonly (readonly [number, number])[] {
  const y = v + 0.5;
  const cruces = contorno
    .flatMap((a, i) => {
      const b = contorno[(i + 1) % contorno.length] ?? a;
      return a[1] <= y !== b[1] <= y ? [a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0])] : [];
    })
    .toSorted((a, b) => a - b)
    .map((u) => Math.min(PANTALLA.ancho, Math.max(0, Math.round(u))));
  return cruces.flatMap((desde, i) => {
    const hasta = cruces[i + 1];
    return i % 2 === 0 && hasta !== undefined && hasta > desde ? [[desde, hasta] as const] : [];
  });
}

/** Los píxeles de una figura, y los que quedan al comparar cada uno con lo que ya había en el búfer de profundidad. */
export function pasanLaPrueba(
  { contorno, cerca }: Figura,
  { poligonos, tramos }: Pick<Imagen, 'poligonos' | 'tramos'>,
): { readonly todos: number; readonly pasan: number } {
  const de = new Map(poligonos.map((uno) => [uno.id, uno]));
  let [todos, pasan] = [0, 0];
  for (let v = 0; v < PANTALLA.alto; v += 1)
    for (const [desde, hasta] of dentroDe(contorno, v)) {
      todos += hasta - desde;
      for (const { de: quien, u, cuantos } of tramos.filter((tramo) => tramo.v === v)) {
        const detras = de.get(quien);
        for (let uno = Math.max(u, desde); uno < Math.min(u + cuantos, hasta); uno += 1)
          if (detras === undefined || cerca >= cercaEn(detras, [uno + 0.5, v + 0.5])) pasan += 1;
      }
    }
  return { todos, pasan };
}

/* — Texturas y caché ————————————————————————————————————————————————————————————— */

/** De cuál de los cuatro tamaños se pinta una pared, según los píxeles que ocupa un téxel suyo donde más cerca está. */
const DESDE = [1, 0.4, 0.2] as const;
export function tamanoDe(masCerca: number): 0 | 1 | 2 | 3 {
  const porTexel = (FOCO * masCerca) / TEXELES;
  return porTexel >= DESDE[0] ? 0 : porTexel >= DESDE[1] ? 1 : porTexel >= DESDE[2] ? 2 : 3;
}
export const bytesDe = ({ desde, hasta }: Cara, tamano: number): number =>
  ((hasta - desde) * TEXELES * ALTO * TEXELES) / 4 ** tamano;

export interface Superficie {
  readonly id: string;
  readonly tamano: number;
  readonly bytes: number;
}
export interface Bloque {
  readonly de: Superficie | null;
  readonly en: number;
  readonly bytes: number;
}
export interface Cache {
  readonly bloques: readonly Bloque[];
  /** Por dónde va: el siguiente bloque se hace ahí. */
  readonly aguja: number;
}
/** Siete veces y media menos que en el juego, para que se llene en tres imágenes. */
export const CABEN = 80 * 1024;
export const VACIA: Cache = { bloques: [{ de: null, en: 0, bytes: CABEN }], aguja: 0 };

/** Si sobra menos que esto, el resto se queda pegado al bloque. */
const MIGAJA = 256;
const misma = (a: Superficie | null, b: Superficie): boolean => a?.id === b.id && a.tamano === b.tamano;
export const tiene = ({ bloques }: Cache, cual: Superficie): boolean =>
  bloques.some(({ de }) => misma(de, cual));

/** Hace sitio en la aguja, quitando a quien haya. Si no cabe hasta el final, se vuelve al principio. */
export function guardar({ bloques, aguja }: Cache, cual: Superficie): Cache {
  const desde = aguja > CABEN - cual.bytes ? 0 : aguja;
  const antes = bloques.filter(({ en }) => en < desde);
  let hasta = desde;
  const detras = bloques.filter(({ en, bytes }) => {
    if (en < desde) return false;
    if (hasta - desde >= cual.bytes) return true;
    hasta = en + bytes;
    return false;
  });
  const sobra = hasta - desde - cual.bytes;
  const [suyo, suelto] = sobra > MIGAJA ? [cual.bytes, sobra] : [cual.bytes + sobra, 0];
  return {
    bloques: [
      ...antes,
      { de: cual, en: desde, bytes: suyo },
      ...(suelto > 0 ? [{ de: null, en: desde + suyo, bytes: suelto }] : []),
      ...detras,
    ],
    aguja: desde + suyo >= CABEN ? 0 : desde + suyo,
  };
}

/** Pasa por la caché lo que se ve en una imagen: lo que está, se usa, y lo que falta, se hace. */
export function pasar(
  cache: Cache,
  vistas: readonly Superficie[],
  rehacer: ReadonlySet<string> = new Set(),
): { readonly cache: Cache; readonly hechas: readonly Superficie[] } {
  const hechas: Superficie[] = [];
  let ahora = cache;
  for (const cual of vistas) {
    if (tiene(ahora, cual)) {
      if (rehacer.has(cual.id)) hechas.push(cual);
      continue;
    }
    ahora = guardar(ahora, cual);
    hechas.push(cual);
  }
  return { cache: ahora, hechas };
}

/* — Una luz que dura unas imágenes ————————————————————————————————————————————————— */

export interface Explosion {
  readonly en: Punto;
  readonly alto: number;
  /** Hasta dónde llega, en téxeles. */
  readonly alcance: number;
}
/** Una explosión empieza con este alcance y pierde 300 por segundo. A la mitad de un segundo se apaga. */
export const ESTALLA = 350;
export const alCabo = (segundos: number): number => ESTALLA - 300 * segundos;

/** Lo que le queda de alcance al llegar al plano de una pared, por delante o por detrás. */
export const leLlega = ({ en, alcance }: Explosion, { eje, en: donde }: Cara): number =>
  alcance - Math.abs(en[eje] - donde) * TEXELES;

/**
 * Las medidas de una pared con la explosión sumada. No se mira si hay algo en medio, y en vez de la distancia se usa la
 * mayor de las dos partes más la mitad de la otra, que no necesita raíces.
 */
export function conExplosion(
  medidas: readonly Medida[],
  cara: Cara,
  explosion: Explosion,
): readonly number[] {
  const queda = leLlega(explosion, cara);
  const a = explosion.en[cara.eje === 0 ? 1 : 0] - cara.desde;
  return medidas.map(({ s, t, valor }) => {
    const [ds, dt] = [Math.abs(a - s) * TEXELES, Math.abs(explosion.alto - t) * TEXELES];
    const lejos = Math.max(ds, dt) + Math.min(ds, dt) / 2;
    return Math.min(TOPE, valor + Math.max(0, queda - lejos));
  });
}

/* — Todo junto ————————————————————————————————————————————————————————————————— */

export interface Imagen {
  readonly recorrido: Recorrido;
  readonly poligonos: readonly Poligono[];
  readonly tramos: readonly Tramo[];
  /** Las paredes que se quedan con algún tramo, en el orden en que se pintan. */
  readonly superficies: readonly Superficie[];
}

/** Con la lista llena, los polígonos que siguen llegando se tiran: caben los primeros `sitio`, que son los más cercanos. */
export function hacerImagen(
  arbol: Arbol,
  ojo: Ojo,
  marcada: (hoja: number) => boolean,
  moviles: readonly Movil[] = [],
  sitio = Infinity,
): Imagen {
  const recorrido = recorrer(arbol, ojo, marcada, moviles);
  const poligonos = proyectados(recorrido.lista, ojo).slice(0, sitio);
  const tramos = repartir(poligonos);
  const conTramo = new Set(tramos.map(({ de }) => de));
  return {
    recorrido,
    poligonos,
    tramos,
    superficies: poligonos.flatMap(({ id, cara, masCerca }): readonly Superficie[] => {
      if (cara === null || !conTramo.has(id)) return [];
      const tamano = tamanoDe(masCerca);
      return [{ id, tamano, bytes: bytesDe(cara, tamano) }];
    }),
  };
}

/** Lo que se ve de cada pared a la altura de los ojos, de izquierda a derecha. */
export const aLaVista = ({
  poligonos,
}: Imagen): readonly { readonly poligono: Poligono; readonly u: readonly [number, number] }[] =>
  barrer(poligonos, MEDIO_Y).flatMap(({ de, u, cuantos }) => {
    const poligono = poligonos.find(({ id }) => id === de);
    return poligono === undefined ? [] : [{ poligono, u: [u, u + cuantos] as const }];
  });
