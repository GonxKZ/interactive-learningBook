/**
 * El nombre de la pieza que se mira en el aire. Es lo que dice de qué se está hablando, así que siempre está: si no cabe en
 * un renglón, se parte en varios, y si tampoco, se arrima al borde. Se escribe en una esquina y sin línea el de la pieza de
 * la que no se ve ningún punto, porque es toda la lámina o queda detrás de otra, y el de la que está tan rodeada de letra
 * que cualquier línea tacharía algo.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import { area, recortar } from '../grabado/geometria.ts';
import type { Punto } from '../grabado/geometria.ts';
import { colocadorDe, fueraDe, tachados } from './llamadas.ts';
import type { Ancla, Bulto, Pagina, Rectangulo, Rumbo, Suelto } from './llamadas.ts';

/** Lo ancho que puede ser un renglón del nombre, en veces la letra: entero, y partido en cada vez más renglones. */
export const RENGLONES: readonly number[] = [Infinity, 12, 7];

export interface Medida {
  readonly ancho: number;
  readonly alto: number;
}

/** La página en la que se escribe un nombre: ni pegado al borde ni metido en el pliegue del libro abierto. */
export const paginaDeNombres = ({ ancho, alto }: Medida, aDoblePagina: boolean): Pagina => ({
  ancho,
  alto,
  borde: 10,
  ...(aDoblePagina ? { pliegue: ancho * 0.021 } : {}),
});

/** Lo que mide un renglón, el aire que lleva alrededor y lo que ocupa una letra, en veces la letra. Como en `levantable.css`. */
const RENGLON = 1.1;
const AIRE = { ancho: 0.8, alto: 0.26 } as const;
const POR_LETRA = 0.5;

/** Lo que ocupa un nombre escrito de cada una de las formas, sin un navegador que lo mida. */
export const medidasDelNombre = (nombre: string, letra: number): readonly Medida[] =>
  RENGLONES.map((maximo) => {
    const renglones: number[] = [];
    for (const palabra of nombre.split(' ')) {
      const largo = Array.from(palabra).length * POR_LETRA;
      const ultimo = renglones.at(-1);
      const seguido = ultimo === undefined ? largo : ultimo + POR_LETRA + largo;
      if (ultimo === undefined || seguido > maximo) renglones.push(largo);
      else renglones[renglones.length - 1] = seguido;
    }
    return {
      ancho: (Math.max(...renglones) + AIRE.ancho) * letra,
      alto: (renglones.length * RENGLON + AIRE.alto) * letra,
    };
  });

/** Dónde estaba escrito ya, para no moverlo si sigue valiendo. */
export interface Puesto {
  /** Cuál de las formas de escribirlo. */
  readonly forma: number;
  /** `null`, si está en una esquina. */
  readonly rumbo: Rumbo | null;
}

export interface Nombre extends Puesto {
  readonly caja: Rectangulo;
  /** De la pieza al nombre. `null`, si no lleva línea. */
  readonly linea: readonly [desde: Punto, hasta: Punto] | null;
  /** Qué parte de lo que se ve de la pieza tapa su propio nombre, de 0 a 1. */
  readonly tapa: number;
}

interface PorNombrar {
  readonly pieza: IdPieza;
  /** Una por cada forma de escribirlo, de la que menos renglones tiene a la que más. */
  readonly medidas: readonly Medida[];
  readonly anclas: readonly Ancla[];
  /** Los demás puntos de la pieza que se ven, por si desde esos la línea tacha algo. Solo se buscan si hacen falta. */
  readonly otras?: () => readonly Ancla[];
  readonly antes?: Puesto | null;
}

/** Lo que hay dibujado: lo que ocupa cada pieza y lo que hay escrito en ellas. */
interface Dibujado {
  readonly bultos: readonly Bulto[];
  readonly letras: readonly Suelto[];
}

const enPuntos = ([x0, y0, x1, y1]: Rectangulo): readonly Punto[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const seTocan = (a: Rectangulo, b: Rectangulo): boolean =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const cubierto = (caja: Rectangulo, bulto: Bulto): number =>
  seTocan(caja, bulto.caja) ? Math.abs(area(recortar(enPuntos(caja), bulto.contorno))) : 0;

/** Lo que tapa una caja, de 0 a 1. */
interface Balanza {
  /** De todo lo que se ve de la pieza, la parte que queda debajo. */
  readonly suya: (caja: Rectangulo) => number;
  /** De la caja, la parte que cae encima de otra pieza. Si son varias, la de la que más. */
  readonly ajena: (caja: Rectangulo) => number;
}

function balanzaDe(quien: string, bultos: readonly Bulto[], { ancho, alto }: Medida): Balanza {
  const suyos = bultos.filter((bulto) => bulto.quien === quien);
  // De lo menudo que tiene alrededor no se nota si lo tapa.
  const ajenos = bultos.filter(
    (bulto) => bulto.quien !== quien && Math.abs(area(bulto.contorno)) > (ancho * alto) / 200,
  );
  const deLoSuyo = (caja: Rectangulo): number =>
    suyos.reduce((total, bulto) => total + cubierto(caja, bulto), 0);
  const seVe = deLoSuyo([0, 0, ancho, alto]);
  return {
    suya: (caja) => (seVe > 0 ? deLoSuyo(caja) / seVe : 0),
    ajena: (caja) =>
      Math.max(0, ...ajenos.map((bulto) => cubierto(caja, bulto))) /
      ((caja[2] - caja[0]) * (caja[3] - caja[1])),
  };
}

/** La caja, corrida lo justo para que quede entera en la página en la que está su pieza. */
function arrimar({ ancho, alto }: Medida, [x, y]: Punto, desde: Punto, pagina: Pagina): Rectangulo {
  const { borde, pliegue } = pagina;
  const centro = pagina.ancho / 2;
  const [izquierda, derecha] =
    pliegue === undefined
      ? [borde, pagina.ancho - borde]
      : desde[0] < centro
        ? [borde, centro - pliegue]
        : [centro + pliegue, pagina.ancho - borde];
  const x0 = Math.max(izquierda, Math.min(derecha - ancho, x - ancho / 2));
  const y0 = Math.max(borde, Math.min(pagina.alto - borde - alto, y - alto / 2));
  return [x0, y0, x0 + ancho, y0 + alto];
}

/** Si cabe en una página, aunque sea justo. */
function entra({ ancho, alto }: Medida, { ancho: papel, alto: largo, borde, pliegue }: Pagina): boolean {
  const deAncho = pliegue === undefined ? papel - 2 * borde : papel / 2 - pliegue - borde;
  return ancho <= deAncho && alto <= largo - 2 * borde;
}

/** Lo que se separa el nombre de su punto, como poco, en píxeles: menos que esto no se ve la línea. */
const DESPEGADO = 6;
const VUELTA = Array.from({ length: 16 }, (_, i) => (i / 16) * 2 * Math.PI);
const LEJOS = [1.2, 2.2, 3.4, 5, 7] as const;

/** La parte de una pieza que puede tapar su nombre sin que se busque otro sitio. */
const DEMASIADO = 0.15;

/** Un nombre y su nota: cuanto más baja, mejor puesto está. */
interface Calificado {
  readonly nombre: Nombre;
  readonly nota: number;
}

/** Un sitio pegado al borde para el nombre que cuelga de un punto. */
interface Arrimo extends Pick<Nombre, 'forma' | 'rumbo' | 'caja'> {
  readonly hasta: Punto;
  /** Lo feo que queda, sin contar lo que tape. */
  readonly fea: number;
}

function* arrimosDe([x, y]: Punto, medidas: readonly Medida[], pagina: Pagina): Generator<Arrimo> {
  const renglon = medidas[0]?.alto ?? 0;
  for (const [forma, medida] of medidas.entries()) {
    if (!entra(medida, pagina)) continue;
    for (const lejos of LEJOS) {
      for (const angulo of VUELTA) {
        const [dx, dy] = [Math.cos(angulo), Math.sin(angulo)];
        const hacia = lejos * renglon;
        const caja = arrimar(
          medida,
          [x + dx * (hacia + medida.ancho / 2), y + dy * (hacia + medida.alto / 2)],
          [x, y],
          pagina,
        );
        const hasta: Punto = [
          Math.max(caja[0], Math.min(caja[2], x)),
          Math.max(caja[1], Math.min(caja[3], y)),
        ];
        const largo = Math.hypot(hasta[0] - x, hasta[1] - y);
        if (largo < DESPEGADO) continue;
        yield { forma, rumbo: { angulo, lejos }, caja, hasta, fea: forma * 0.4 + largo / renglon / 6 };
      }
    }
  }
}

/**
 * Un nombre que no cabe donde le toca: se arrima al borde, por donde menos tape. Se empieza por el primer punto de la pieza
 * y, si desde él la tapa demasiado, se sigue con los demás. `null`, si por todas partes tacharía algo.
 */
function arrimado(
  { medidas }: PorNombrar,
  anclas: readonly Ancla[],
  { bultos, letras }: Dibujado,
  pagina: Pagina,
): Nombre | null {
  const balanzas = new Map<string, Balanza>();
  let mejor: Calificado | null = null;
  for (const { quien, en } of anclas) {
    const balanza = balanzas.get(quien) ?? balanzaDe(quien, bultos, pagina);
    balanzas.set(quien, balanza);
    for (const { forma, rumbo, caja, hasta, fea } of arrimosDe(en, medidas, pagina)) {
      // Primero lo que menos cuesta mirar: medir lo que tapa es lo más lento.
      const tope = mejor?.nota ?? Infinity;
      if (fea >= tope || tachados(en, hasta, letras) > 0) continue;
      const tapa = balanza.suya(caja);
      const sinLoAjeno = fea + tapa * 12;
      if (sinLoAjeno >= tope) continue;
      const nota = sinLoAjeno + balanza.ajena(caja) * 2;
      if (nota < tope) mejor = { nombre: { forma, rumbo, caja, linea: [en, hasta], tapa }, nota };
    }
    if (mejor !== null && mejor.nombre.tapa < DEMASIADO) break;
  }
  return mejor?.nombre ?? null;
}

/** Sin línea, en la esquina que menos tape o, si en todas tapa bastante de su pieza, en otro punto del borde. */
function enUnaEsquina({ medidas, pieza }: PorNombrar, bultos: readonly Bulto[], pagina: Pagina): Nombre {
  const { ancho, alto, borde } = pagina;
  const { suya, ajena } = balanzaDe(pieza, bultos, pagina);
  const cual = medidas.findIndex((medida) => entra(medida, pagina));
  const forma = cual < 0 ? medidas.length - 1 : cual;
  const medida = medidas[forma] ?? { ancho: 0, alto: 0 };
  const enElBorde = (partes: readonly number[]): readonly Punto[] => [
    ...[0, alto].flatMap((y) => partes.map((parte): Punto => [ancho * parte, y])),
    ...[0, ancho].flatMap((x) => partes.map((parte): Punto => [x, alto * parte])),
  ];
  const probar = (puntos: readonly Punto[]) =>
    puntos
      .map((punto) => {
        const caja = arrimar(medida, punto, punto, pagina);
        const tapa = suya(caja);
        return { caja, tapa, nota: tapa + ajena(caja) };
      })
      .toSorted((a, b) => a.nota - b.nota)[0];
  const esquina = probar(enElBorde([0, 1]));
  const otro =
    esquina === undefined || esquina.tapa < DEMASIADO ? undefined : probar(enElBorde([0.25, 0.5, 0.75]));
  const mejor = (otro?.tapa ?? Infinity) < (esquina?.tapa ?? 0) ? otro : esquina;
  return {
    forma,
    rumbo: null,
    caja: mejor?.caja ?? [borde, borde, borde + medida.ancho, borde + medida.alto],
    linea: null,
    tapa: mejor?.tapa ?? 0,
  };
}

/** El sitio del nombre si cuelga de alguno de estos puntos. `null`, si por todas partes tacharía algo. */
function desdeEstos(
  que: PorNombrar,
  puntos: readonly Ancla[],
  dibujado: Dibujado,
  pagina: Pagina,
): Nombre | null {
  const { pieza, medidas, antes } = que;
  const { bultos, letras } = dibujado;
  const seLibra = fueraDe(letras);
  const anclas = puntos.filter(
    ({ en }) => en[0] >= 0 && en[1] >= 0 && en[0] <= pagina.ancho && en[1] <= pagina.alto && seLibra(en),
  );
  if (anclas.length === 0) return null;
  const colocar = colocadorDe(bultos, pagina, [], letras, 'deprisa');
  let mejor: Calificado | null = null;
  const formas = [...medidas.entries()].toSorted(
    ([a], [b]) => Number(b === antes?.forma) - Number(a === antes?.forma) || a - b,
  );
  for (const [forma, medida] of formas) {
    const rumbo = forma === antes?.forma ? (antes.rumbo ?? undefined) : undefined;
    const [llamada] = colocar([{ pieza, ...medida, anclas, ...(rumbo === undefined ? {} : { rumbo }) }]);
    if (llamada === undefined || llamada.tacha > 0) continue;
    const { caja, desde, hasta, pisa, tapa } = llamada;
    const quien = anclas.find(({ en }) => en[0] === desde[0] && en[1] === desde[1])?.quien ?? pieza;
    const suya = tapa === 0 ? 0 : balanzaDe(quien, bultos, pagina).suya(caja);
    const nombre: Nombre = { forma, rumbo: llamada.rumbo, caja, linea: [desde, hasta], tapa: suya };
    if (pisa + tapa === 0) return nombre;
    const nota = pisa * 4 + tapa + suya * 12 + forma * 0.4;
    if (mejor === null || nota < mejor.nota) mejor = { nombre, nota };
  }
  if (mejor !== null && mejor.nombre.tapa < DEMASIADO) return mejor.nombre;
  const alBorde = arrimado(que, anclas, dibujado, pagina);
  if (mejor === null || alBorde === null) return mejor?.nombre ?? alBorde;
  return alBorde.tapa < mejor.nombre.tapa ? alBorde : mejor.nombre;
}

/** El sitio del nombre de una pieza. Lo hay siempre. */
export function nombrar(
  que: PorNombrar,
  bultos: readonly Bulto[],
  pagina: Pagina,
  letras: readonly Suelto[] = [],
): Nombre {
  let mejor: Nombre | null = null;
  for (const puntos of [() => que.anclas, que.otras ?? (() => [])]) {
    const nombre = desdeEstos(que, puntos(), { bultos, letras }, pagina);
    if (nombre === null) continue;
    if (nombre.tapa < DEMASIADO) return nombre;
    if (mejor === null || nombre.tapa < mejor.tapa) mejor = nombre;
  }
  const sinLinea = enUnaEsquina(que, bultos, pagina);
  // Quedarse sin línea también cuesta: solo compensa si así se ve bastante más de la pieza.
  return mejor === null || sinLinea.tapa + DEMASIADO < mejor.tapa ? sinLinea : mejor;
}
