/**
 * Dónde se escribe el nombre de una pieza y por dónde le llega su línea.
 *
 * La línea no pisa ninguna otra pieza ni cruza el pliegue, y el nombre queda entero en una de las dos páginas. Solo
 * puede pasar por encima de aquello sobre lo que está la pieza: a un contacto se llega cruzando la placa. Lo que está
 * escrito en el dibujo tampoco lo cruza, porque lleva un borde blanco que se comería las letras. Lo usan la estampa, al
 * construir la página, y la lámina levantada, cada vez que cambia lo que se ve.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import { cuerposDe } from '../grabado/cuerpos.ts';
import { area, dentroDe, envolvente, estaDentro, recortar } from '../grabado/geometria.ts';
import type { Camara, Punto } from '../grabado/geometria.ts';
import { tintaDe } from '../grabado/tinta.ts';
import { DEJA_UNA_MOTA } from '../grabado/visibles.ts';
import { alReves, cuaternion, girar, mezcla, por, resta, suma } from '../montaje/algebra.ts';
import type { Cuaternion } from '../montaje/algebra.ts';
import { proyectar } from '../montaje/camara.ts';
import { apartado, turnosDe } from '../montaje/despiece.ts';
import type { Copias, Impreso, Solido, V3 } from '../montaje/montaje.ts';

export type Rectangulo = readonly [x0: number, y0: number, x1: number, y1: number];

/** Lo que ocupa un sólido, con todas sus copias, en la lámina. */
export interface Bulto {
  /** `chip#4`, o el nombre de la pieza si solo hay una. */
  readonly quien: string;
  readonly pieza: IdPieza;
  readonly contorno: readonly Punto[];
  readonly caja: Rectangulo;
  /** Los dos extremos de lo que ocupa en el montaje, contados desde el ojo. Dicen qué está delante de qué. */
  readonly sitio?: readonly [V3, V3];
}

/** Un punto de una pieza al que puede llegar su línea. */
export interface Ancla {
  readonly quien: string;
  readonly en: Punto;
  /** El mismo punto, en el montaje. */
  readonly lugar?: V3;
  /** Cuánto peor es que las demás: con 1, se prefiere una línea tres renglones más larga. */
  readonly peor?: number;
}

export interface Pagina {
  readonly ancho: number;
  readonly alto: number;
  /** Lo que se deja libre junto al borde. */
  readonly borde: number;
  /** Lo que se deja libre a cada lado del centro, donde se dobla el libro. En una sola página no está. */
  readonly pliegue?: number;
  /** Lo que mide de radio, con su borde, el punto del que sale cada línea. */
  readonly punto?: number;
}

export interface Pedido {
  readonly pieza: IdPieza;
  /** Lo que mide el nombre escrito. */
  readonly ancho: number;
  readonly alto: number;
  readonly anclas: readonly Ancla[];
  /** Por dónde le llegaba ya la línea. Si sigue valiendo, no se cambia de sitio. */
  readonly rumbo?: Rumbo;
}

/** De la pieza al nombre: hacia dónde y a qué distancia, en veces el alto de la letra. */
export interface Rumbo {
  readonly angulo: number;
  readonly lejos: number;
}

export interface Llamada {
  readonly pieza: IdPieza;
  readonly rumbo: Rumbo;
  readonly caja: Rectangulo;
  readonly desde: Punto;
  readonly hasta: Punto;
  /** A cuántas piezas ajenas pisa la línea, y cuántas tapa el nombre. En una vista despejada, ninguna. */
  readonly pisa: number;
  readonly tapa: number;
  /** Los textos del dibujo por los que pasa la línea. */
  readonly tacha: number;
}

const quienEs = ({ pieza = '', ejemplar }: Solido): string =>
  ejemplar === undefined ? pieza : `${pieza}#${ejemplar}`;

const esquinas = (a: V3, b: V3): readonly V3[] =>
  [a[0], b[0]].flatMap((x) => [a[1], b[1]].flatMap((y) => [a[2], b[2]].map((z): V3 => [x, y, z])));

const TRAMOS = 10;

/** Un punto de un hilo, de 0 a 1, desde donde empieza: la curva que le da el motor. */
const enElHilo = ({ en, hasta, arco = 0 }: Extract<Solido, { forma: 'hilo' }>, t: number): V3 =>
  suma(por(resta(hasta, en), t), [0, 4 * arco * t * (1 - t), 0]);

/** Lo que ocupa un sólido alrededor de su sitio, antes de girarlo y sin contar las copias. */
function huecoDe(solido: Solido): readonly V3[] {
  if ('mide' in solido) {
    const [x, y, z] = solido.mide;
    return esquinas([-x / 2, 0, -z / 2], [x / 2, y, z / 2]);
  }
  if (solido.forma === 'hilo') {
    return Array.from({ length: TRAMOS + 1 }, (_, k) => enElHilo(solido, k / TRAMOS));
  }
  if (solido.forma === 'nube') return [];
  const { hoja, grosor = 0 } = solido;
  if (hoja.pliegues !== undefined) {
    const { copias: _, giro: __, ...suelta } = solido;
    return cuerposDe({ ...suelta, en: [0, 0, 0] }).flatMap(({ vertices }) => vertices);
  }
  return hoja.contorno.flatMap(([x, z]): V3[] => [
    [x, 0, z],
    [x, grosor, z],
  ]);
}

/** Lo que ocupan juntas todas las copias de un sólido: las filas y las columnas llegan hasta las cuatro esquinas. */
function conCopias(suyo: readonly V3[], solido: Solido, copias: Copias): readonly V3[] {
  const hastaLaUltima = (k: 0 | 1 | 2): readonly number[] => [
    ...new Set([0, (copias.cuantas[k] - 1) * copias.paso[k]]),
  ];
  const todos = hastaLaUltima(0).flatMap((x) =>
    hastaLaUltima(1).flatMap((y) => hastaLaUltima(2).flatMap((z) => suyo.map((p) => suma(p, [x, y, z])))),
  );
  return 'mide' in solido ? esquinas(extremo(todos, Math.min), extremo(todos, Math.max)) : todos;
}

/** Un sólido en su sitio, con lo que se haya apartado. */
interface Puesto {
  readonly solido: Solido;
  readonly en: V3;
  readonly giro: Cuaternion | null;
  /** Vértices de lo que ocupa, en sus propios ejes, y la caja que los encierra. */
  readonly hueco: readonly V3[];
  readonly desde: V3;
  readonly hasta: V3;
}

const extremo = (puntos: readonly V3[], cual: (a: number, b: number) => number): V3 =>
  puntos.reduce((a, b): V3 => [cual(a[0], b[0]), cual(a[1], b[1]), cual(a[2], b[2])]);

/** De cada dibujo, lo último que se puso en su sitio: por lo mismo se pregunta muchas veces seguidas. */
const yaPuestos = new WeakMap<
  readonly Solido[],
  { readonly despiece: number; readonly puestos: readonly Puesto[] }
>();

function ponerlos(solidos: readonly Solido[], despiece: number): readonly Puesto[] {
  const ya = yaPuestos.get(solidos);
  if (ya?.despiece === despiece) return ya.puestos;
  const turnos = turnosDe(solidos);
  const puestos = solidos.flatMap((solido) => {
    const suyo = huecoDe(solido);
    if (suyo.length === 0) return [];
    const { aparte, giro } = solido;
    const cuanto =
      aparte === undefined ? 0 : apartado(despiece, turnos.indexOf(solido.turno ?? 0), turnos.length);
    const suGiro = giro === undefined ? null : cuaternion(giro);
    // Las copias giran cada una en su sitio y la fila no, así que lo que ocupan ya no está girado.
    const { copias } = solido;
    const hueco =
      copias === undefined
        ? suyo
        : conCopias(suGiro === null ? suyo : suyo.map((p) => girar(p, suGiro)), solido, copias);
    return [
      {
        solido,
        en: suma(solido.en, por(aparte ?? [0, 0, 0], cuanto)),
        giro: copias === undefined ? suGiro : null,
        hueco,
        desde: extremo(hueco, Math.min),
        hasta: extremo(hueco, Math.max),
      },
    ];
  });
  yaPuestos.set(solidos, { despiece, puestos });
  return puestos;
}

const enElMontaje = ({ en, giro }: Puesto, p: V3): V3 => suma(en, giro === null ? p : girar(p, giro));

/** Las esquinas de lo que ocupa cada sólido, donde haya quedado al apartarse. Una nube de puntos no tiene. */
export const esquinasDe = (
  solidos: readonly Solido[],
  despiece: number,
): readonly { readonly solido: Solido; readonly puntos: readonly V3[] }[] =>
  ponerlos(solidos, despiece).map((puesto) => ({
    solido: puesto.solido,
    puntos: puesto.hueco.map((p) => enElMontaje(puesto, p)),
  }));

/** Dónde cae un punto del montaje en la lámina, y a cuánto está del ojo. */
export type Proyector = (p: V3) => { readonly x: number; readonly y: number; readonly fondo: number };

/** Desde dónde se mira un montaje. */
export interface Mirada {
  readonly ojo: V3;
  readonly proyector: Proyector;
}

/** Lo que ve la cámara de una estampa, en puntos de la estampa. */
export const miradaDe = ({ delMontaje, ojo, ancho, alto }: Camara): Mirada => ({
  ojo,
  proyector: (p) => {
    const { x, y, fondo } = proyectar(delMontaje, p);
    return { x: x * ancho, y: y * alto, fondo };
  },
});

const cajaDe = (puntos: readonly Punto[]): Rectangulo => {
  const [xs, ys] = [puntos.map((p) => p[0]), puntos.map((p) => p[1])];
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
};

/** Lo que ocupa en la lámina, o `null` si llega hasta detrás del ojo: entonces es el suelo de todo lo demás. */
function contornoDe(puesto: Puesto, { proyector }: Mirada): Suelto | null {
  const vistos = puesto.hueco.map((p) => proyector(enElMontaje(puesto, p)));
  if (vistos.some(({ fondo }) => fondo <= 0)) return null;
  const contorno = envolvente(vistos.map(({ x, y }): Punto => [x, y]));
  return { contorno, caja: cajaDe(contorno) };
}

function bultoDe(puesto: Puesto, mirada: Mirada): Bulto | null {
  const { solido, hueco } = puesto;
  const suyo = solido.pieza === undefined ? null : contornoDe(puesto, mirada);
  if (solido.pieza === undefined || suyo === null) return null;
  const enSuSitio = hueco.map((p) => enElMontaje(puesto, p));
  const { ojo } = mirada;
  return {
    quien: quienEs(solido),
    pieza: solido.pieza,
    ...suyo,
    sitio: [resta(extremo(enSuSitio, Math.min), ojo), resta(extremo(enSuSitio, Math.max), ojo)],
  };
}

/** Lo que ocupan en la lámina las piezas con nombre. */
export const bultosDe = (solidos: readonly Solido[], despiece: number, mirada: Mirada): readonly Bulto[] =>
  ponerlos(solidos, despiece).flatMap((puesto) => bultoDe(puesto, mirada) ?? []);

/** Lo que se dibuja sin ser de ninguna pieza: una peana, una placa. No se nombra, pero un nombre encima no se leería. */
export interface Suelto {
  readonly contorno: readonly Punto[];
  readonly caja: Rectangulo;
}

export const sueltosDe = (solidos: readonly Solido[], despiece: number, mirada: Mirada): readonly Suelto[] =>
  ponerlos(solidos, despiece).flatMap((puesto) =>
    puesto.solido.pieza === undefined ? (contornoDe(puesto, mirada) ?? []) : [],
  );

/** Lo que se sale un dibujo del papel que tiene, por el lado que más. Con 0, cabe entero. */
export function loQueSeSale(
  solidos: readonly Solido[],
  despiece: number,
  { proyector }: Mirada,
  { ancho, alto }: Pick<Pagina, 'ancho' | 'alto'>,
): number {
  let mas = 0;
  for (const puesto of ponerlos(solidos, despiece))
    for (const p of puesto.hueco) {
      const { x, y, fondo } = proyector(enElMontaje(puesto, p));
      if (fondo <= 0) return Infinity;
      mas = Math.max(mas, -x, -y, x - ancho, y - alto);
    }
  return mas;
}

/** La pieza que se ve en un punto o, si ahí solo hay papel, la más cercana. Entre dos igual de cerca, la más pequeña. */
export function masCerca<Una extends { readonly caja: Rectangulo }>(
  cajas: readonly Una[],
  [x, y]: Punto,
): Una | null {
  const lejos = ({ caja: [x0, y0, x1, y1] }: Una): number =>
    Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(y0 - y, 0, y - y1));
  const mide = ({ caja: [x0, y0, x1, y1] }: Una): number => (x1 - x0) * (y1 - y0);
  return cajas.reduce<Una | null>((mejor, una) => {
    if (mejor === null) return una;
    const cuanto = lejos(una) - lejos(mejor);
    return cuanto < 0 || (cuanto === 0 && mide(una) < mide(mejor)) ? una : mejor;
  }, null);
}

/** Los sólidos, cada uno donde ha quedado al apartarse. */
export const apartados = (solidos: readonly Solido[], despiece: number): readonly Solido[] =>
  ponerlos(solidos, despiece).map(({ solido: { aparte: _, turno: __, ...suyo }, en }) => ({ ...suyo, en }));

/** Si entre el ojo y un punto se cruza un sólido. */
function tapado(ojo: V3, p: V3, puesto: Puesto): boolean {
  const aLoSuyo = (q: V3): V3 => {
    const local = resta(q, puesto.en);
    return puesto.giro === null ? local : girar(local, alReves(puesto.giro));
  };
  const [de, a] = [aLoSuyo(ojo), aLoSuyo(p)];
  let [entra, sale] = [0, 1 - 1e-3];
  for (const k of [0, 1, 2] as const) {
    const [minimo, maximo] = [puesto.desde[k], puesto.hasta[k]];
    const paso = a[k] - de[k];
    if (Math.abs(paso) < 1e-12) {
      if (de[k] <= minimo || de[k] >= maximo) return false;
      continue;
    }
    const [t0, t1] = [(minimo - de[k]) / paso, (maximo - de[k]) / paso];
    entra = Math.max(entra, Math.min(t0, t1));
    sale = Math.min(sale, Math.max(t0, t1));
  }
  return sale - entra > 1e-6;
}

/** Lo que se sabe que tapa: por una fila de copias, por un papel doblado o a través del vidrio se ve lo de detrás. */
const esOpaco = ({ forma, copias, material }: Solido): boolean =>
  (forma === 'caja' || forma === 'cilindro') && copias === undefined && material !== 'vidrio';

/** Si algo tapa, desde un sitio, un punto de uno de estos sólidos. */
export function quienTapa(solidos: readonly Solido[], ojo: V3): (p: V3, suyo: Solido) => boolean {
  const opacos = ponerlos(solidos, 0).filter(({ solido }) => esOpaco(solido));
  return (p, suyo) => opacos.some((otro) => otro.solido !== suyo && tapado(ojo, p, otro));
}

/** Sólidos de una pieza en los que se buscan anclas y puntos que se prueban en cada uno, del centro hacia fuera. */
const CUANTOS = 12;
const REJILLA: readonly (readonly [number, number])[] = [
  [0.5, 0.5],
  [0.28, 0.5],
  [0.72, 0.5],
  [0.5, 0.2],
  [0.5, 0.8],
  [0.1, 0.5],
  [0.9, 0.5],
  [0.12, 0.88],
  [0.88, 0.88],
  [0.12, 0.12],
  [0.88, 0.12],
];

/** Cuando ninguno de esos sirve: la cara de arriba entera, mirada más de cerca, y las de los lados. */
const APURANDO = [0.5, 0.35, 0.65, 0.2, 0.8, 0.05, 0.95] as const;

/**
 * Los puntos de las caras de los lados que miran hacia el ojo. Solo de una caja suelta: lo demás no tiene lados. El canto
 * de una hoja metida entre otras tampoco sirve, porque de tan fino no llega a dibujarse.
 */
function puntosDeLado(puesto: Puesto, { ojo, proyector }: Mirada): readonly V3[] {
  const { solido, desde, hasta, giro, en } = puesto;
  if (solido.forma !== 'caja' || solido.copias !== undefined) return [];
  const local = giro === null ? resta(ojo, en) : girar(resta(ojo, en), alReves(giro));
  return ([0, 2] as const).flatMap((k) => {
    const borde = local[k] > hasta[k] ? hasta[k] : local[k] < desde[k] ? desde[k] : null;
    if (borde === null) return [];
    const otro = k === 0 ? 2 : 0;
    const punto = (f: number, alto: number): V3 => {
      const p: [number, number, number] = [0, 0, 0];
      p[k] = borde;
      p[otro] = mezcla(desde[otro], hasta[otro], f);
      p[1] = mezcla(desde[1], hasta[1], alto);
      return p;
    };
    const [abajo, arriba] = [punto(0.5, 0), punto(0.5, 1)].map((p) => proyector(enElMontaje(puesto, p)));
    if (abajo === undefined || arriba === undefined) return [];
    if (Math.hypot(arriba.x - abajo.x, arriba.y - abajo.y) < DEJA_UNA_MOTA) return [];
    return APURANDO.flatMap((f) => [0.5, 0.15, 0.85].map((alto) => punto(f, alto)));
  });
}

/** Un punto de la cara de arriba, repartido de 0 a 1. Si hay copias, el centro de la que caiga más cerca. */
function puntoDeArriba({ solido, desde, hasta }: Puesto, fx: number, fz: number): V3 {
  if (solido.forma === 'hilo') return suma(enElHilo(solido, fx), [0, solido.radio, 0]);
  const { copias } = solido;
  const enEje = (k: 0 | 2, f: number): number => {
    const [minimo, maximo] = [desde[k], hasta[k]];
    const cuantas = copias?.cuantas[k] ?? 1;
    if (cuantas === 1) return minimo + (maximo - minimo) * f;
    const paso = Math.abs(copias?.paso[k] ?? 0);
    const una = maximo - minimo - paso * (cuantas - 1);
    return minimo + una / 2 + paso * Math.round(f * (cuantas - 1));
  };
  return [enEje(0, fx), hasta[1], enEje(2, fz)];
}

/** En un recorte de papel, lo que está dentro de su contorno y fuera de sus huecos. En algo redondo, lo que está en su círculo. */
function cabeEn(solido: Solido, [x, , z]: V3): boolean {
  if (solido.forma === 'cilindro' && solido.copias === undefined)
    return Math.hypot((2 * x) / solido.mide[0], (2 * z) / solido.mide[2]) < 1;
  if (solido.forma !== 'hoja') return true;
  const { contorno, huecos = [] } = solido.hoja;
  return estaDentro(contorno, [x, z]) && !huecos.some((hueco) => estaDentro(hueco, [x, z]));
}

/** Lo que ocupa un letrero en la cara en la que está impreso. */
function tintaEn({ texto, letra, en: [x, z], cuerpo }: Impreso): Rectangulo {
  const { ancho, sube, baja } = tintaDe(texto, letra);
  return [x - (ancho * cuerpo) / 2, z - sube * cuerpo, x + (ancho * cuerpo) / 2, z + baja * cuerpo];
}

/** En una cara escrita, los puntos de en medio de cada margen y los de las esquinas: ahí nunca hay letra. */
function puntosDelMargen({ solido, desde, hasta }: Puesto): readonly V3[] {
  const { impresos = [], copias } = solido;
  const escritos = impresos.filter(({ texto }) => texto.trim() !== '');
  if (escritos.length === 0 || copias !== undefined) return [];
  const cajas = escritos.map(tintaEn);
  const [x0, z0] = [Math.min(...cajas.map((una) => una[0])), Math.min(...cajas.map((una) => una[1]))];
  const [x1, z1] = [Math.max(...cajas.map((una) => una[2])), Math.max(...cajas.map((una) => una[3]))];
  const [izquierda, derecha] = [(desde[0] + x0) / 2, (x1 + hasta[0]) / 2];
  const [arriba, abajo] = [(desde[2] + z0) / 2, (z1 + hasta[2]) / 2];
  const [enMedio, aMediaAltura] = [(x0 + x1) / 2, (z0 + z1) / 2];
  const sitios: readonly Punto[] = [
    [enMedio, abajo],
    [enMedio, arriba],
    [izquierda, aMediaAltura],
    [derecha, aMediaAltura],
    ...[izquierda, derecha].flatMap((x) => [abajo, arriba].map((z): Punto => [x, z])),
  ];
  return sitios
    .filter(([x, z]) => x > desde[0] && x < hasta[0] && z > desde[2] && z < hasta[2])
    .map(([x, z]): V3 => [x, hasta[1], z]);
}

/** Lo que cuesta poner un ancla encima de una letra impresa: se prefiere otro sitio si lo hay. */
const SOBRE_LETRA = 0.6;

const tapaLetra = ({ impresos = [] }: Solido, [x, , z]: V3): boolean =>
  impresos.some((impreso) => {
    const [x0, z0, x1, z1] = ampliar(tintaEn(impreso), impreso.cuerpo * 0.15);
    return x > x0 && x < x1 && z > z0 && z < z1;
  });

/**
 * Los puntos de una pieza que se ven y a los que puede llegar una línea, por la cara de arriba. Si a la primera no se
 * encuentra ninguno que sirva, se mira más de cerca.
 */
export function anclasDe(
  pieza: IdPieza,
  solidos: readonly Solido[],
  despiece: number,
  mirada: Mirada,
  sirve: (en: Punto) => boolean = () => true,
): readonly Ancla[] {
  const { ojo, proyector } = mirada;
  const puestos = ponerlos(solidos, despiece);
  const suyos = puestos
    .filter(({ solido }) => solido.pieza === pieza)
    .flatMap((puesto) => {
      const bulto = bultoDe(puesto, mirada);
      return bulto === null ? [] : [{ puesto, mide: Math.abs(area(bulto.contorno)) }];
    });
  // Lo menudo de una pieza no la representa: la placa es la placa, y no una letra de su serigrafía.
  const mayor = Math.max(0, ...suyos.map(({ mide }) => mide));
  const elegidos = suyos.filter(({ mide }) => mide >= mayor * 0.25);
  const salto = Math.max(1, elegidos.length / CUANTOS);
  const repartidos = elegidos.filter((_, i) => Math.floor(i / salto) !== Math.floor((i - 1) / salto));
  // Un hilo es tan fino que no esconde nada, y a través del vidrio se ve lo que hay detrás.
  const tapan = puestos.filter(({ solido }) => solido.forma !== 'hilo' && solido.material !== 'vidrio');
  const anclaEn = (puesto: Puesto, local: V3, peor: number): readonly Ancla[] => {
    if (!cabeEn(puesto.solido, local)) return [];
    const p = enElMontaje(puesto, local);
    if (tapan.some((otro) => otro !== puesto && tapado(ojo, p, otro))) return [];
    const { x, y } = proyector(p);
    const enLetra = tapaLetra(puesto.solido, local) ? SOBRE_LETRA : 0;
    return [{ quien: quienEs(puesto.solido), en: [x, y], lugar: p, peor: peor + enLetra }];
  };
  const aLaPrimera = repartidos.flatMap(({ puesto, mide }) =>
    [...REJILLA.map(([fx, fz]) => puntoDeArriba(puesto, fx, fz)), ...puntosDelMargen(puesto)].flatMap(
      (local, i) => anclaEn(puesto, local, i / 20 + (1 - mide / mayor) / 2),
    ),
  );
  if (aLaPrimera.some(({ en }) => sirve(en))) return aLaPrimera;
  const apurando = repartidos.flatMap(({ puesto }) => {
    const deArriba = APURANDO.flatMap((fx) => APURANDO.map((fz) => puntoDeArriba(puesto, fx, fz)));
    return [...deArriba, ...puntosDeLado(puesto, mirada)].flatMap((local, i) =>
      anclaEn(puesto, local, 0.5 + i / 100),
    );
  });
  return [...aLaPrimera, ...apurando];
}

/** Hacia dónde puede salir una línea, y a cuántas letras de distancia. */
const abanico = (cuantos: number, distancias: readonly number[]): readonly Rumbo[] =>
  distancias.flatMap((lejos) =>
    Array.from({ length: cuantos }, (_, i): Rumbo => ({ angulo: (i / cuantos) * 2 * Math.PI, lejos })),
  );
const RUMBOS = abanico(24, [1.2, 1.7, 2.3, 3, 3.8, 4.8, 6, 7.6, 9.6, 12, 15, 19]);
/** Si por ninguno de esos se llega sin estropear nada, se mira más despacio, y algo más lejos. */
const DESPACIO = abanico(60, [1.2, 1.7, 2.3, 3, 3.8, 4.8, 6, 7, 8, 9.2, 10.5, 12, 13.5, 15, 17, 19, 22, 25]);
/** Las letras de distancia a las que un nombre queda mejor. */
const A_GUSTO = 2.2;
/** Lo que se alarga una línea, en renglones, con tal de no pasar rozando otra pieza. */
const ROZAR = 4;
/**
 * Lo que cuesta estropear algo, siempre más que cualquier rodeo. Un nombre que tapa otra pieza se quita al pasar a ella, y
 * una línea que la pisa la deja ver: lo peor es tachar un texto, que ya no se lee.
 */
const CUESTA = { tapar: 1e2, pisar: 1e4, tachar: 1e6 } as const;
/** Lo que ocupa la línea a cada lado, con su borde blanco, y el punto en el que empieza. Lo mismo dice `levantable.css`. */
const MEDIO_HALO = 2.5;
const PUNTO = 4.1;
const QUEDARSE = 3;
/** Sitios que se miran, del mejor al peor, antes de conformarse con uno que tape algo. */
const TANTEOS = 1000;

/** Todo lo que hay dibujado en la lámina. Una línea puede cruzar lo que no tiene nombre, y un nombre no lo tapa. */
interface Dibujado {
  readonly bultos: readonly Bulto[];
  readonly sueltos: readonly Suelto[];
  /** Los textos impresos en las piezas, en el sitio en el que se ven. */
  readonly letras: readonly Suelto[];
  readonly pagina: Pagina;
}

interface Propuesta extends Omit<Llamada, 'pisa' | 'tapa' | 'tacha'> {
  readonly ancla: Ancla;
  /** Lo feo que queda, sin contar lo malo que sea su punto. */
  readonly fea: number;
}

/** El nombre al final de su línea: encima, debajo o al lado, y empezando o acabando donde llega la línea. */
function proponer({ pieza, ancho, alto }: Pedido, ancla: Ancla, rumbo: Rumbo): Propuesta {
  const [dx, dy] = [Math.cos(rumbo.angulo), Math.sin(rumbo.angulo)];
  const desde = ancla.en;
  const hasta: Punto = [desde[0] + dx * rumbo.lejos * alto, desde[1] + dy * rumbo.lejos * alto];
  const deLado = Math.abs(dy) < 0.3;
  const reparto = deLado ? (dx > 0 ? 0 : 1) : 0.5 - 0.5 * Math.min(1, Math.max(-1, dx * 1.6));
  const x0 = hasta[0] - reparto * ancho;
  const y0 = deLado ? hasta[1] - alto / 2 : dy < 0 ? hasta[1] - alto : hasta[1];
  const lejos = rumbo.lejos - A_GUSTO;
  return {
    pieza,
    rumbo,
    ancla,
    desde,
    hasta,
    caja: [x0, y0, x0 + ancho, y0 + alto],
    // Mejor corta, mejor hacia arriba y mejor inclinada que tumbada. El seno de 180 grados no da cero justo.
    fea: Math.abs(lejos) * (lejos < 0 ? 1.4 : 1) + (dy > 1e-9 ? 0.7 : 0) + dx ** 4 * 1.2,
  };
}

/** Si el nombre queda entero en una página, y su línea también. */
function cabe({ caja, desde, hasta }: Propuesta, { ancho, alto, borde, pliegue }: Pagina): boolean {
  const [x0, y0, x1, y1] = caja;
  if (x0 < borde || y0 < borde || x1 > ancho - borde || y1 > alto - borde) return false;
  if (pliegue === undefined) return true;
  const centro = ancho / 2;
  return hasta[0] < centro
    ? x1 <= centro - pliegue && desde[0] <= centro
    : x0 >= centro + pliegue && desde[0] >= centro;
}

const sePisan = (a: Rectangulo, b: Rectangulo): boolean =>
  a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
const enPuntos = ([x0, y0, x1, y1]: Rectangulo): readonly Punto[] => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
];
const ampliar = ([x0, y0, x1, y1]: Rectangulo, cuanto: number): Rectangulo => [
  x0 - cuanto,
  y0 - cuanto,
  x1 + cuanto,
  y1 + cuanto,
];

function seCruzan([a, b]: readonly [Punto, Punto], [c, d]: readonly [Punto, Punto]): boolean {
  const lado = (p: Punto, q: Punto, r: Punto): number =>
    (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return lado(a, b, c) > 0 !== lado(a, b, d) > 0 && lado(c, d, a) > 0 !== lado(c, d, b) > 0;
}

/** Si un nombre y su línea dejan en paz a otro nombre ya escrito y a la suya. */
function convive(una: Propuesta, otra: Llamada, aire: number): boolean {
  return (
    !sePisan(ampliar(una.caja, aire), otra.caja) &&
    dentroDe(enPuntos(ampliar(otra.caja, aire / 2)), una.desde, una.hasta).length === 0 &&
    dentroDe(enPuntos(ampliar(una.caja, aire / 2)), otra.desde, otra.hasta).length === 0 &&
    !seCruzan([una.desde, una.hasta], [otra.desde, otra.hasta])
  );
}

/** Si una pieza no puede tapar a otra: un plano las separa, y el ojo está del lado de la otra o en el propio plano. */
function noLaTapa({ sitio: suya }: Bulto, { sitio: otra }: Bulto): boolean {
  if (suya === undefined || otra === undefined) return false;
  return ([0, 1, 2] as const).some((k) => {
    const [desde, hasta] = [suya[0][k], suya[1][k]];
    return (hasta < 1e-6 && otra[0][k] > hasta - 1e-6) || (desde > -1e-6 && otra[1][k] < desde + 1e-6);
  });
}

/** Lo que una línea que sale de un punto puede cruzar y lo que no. */
interface Terreno {
  readonly propios: readonly Bulto[];
  /** Las piezas que no están debajo del punto. */
  readonly ajenos: readonly Bulto[];
  /** De ellas, las que se ven aunque la línea no haya salido aún de su pieza: un chip, sobre la placa. */
  readonly delante: ReadonlySet<Bulto>;
}

function terrenoDe({ quien, en }: Ancla, bultos: readonly Bulto[]): Terreno {
  const debajo = new Set([quien]);
  for (const { quien: otra, contorno } of bultos) if (estaDentro(contorno, en)) debajo.add(otra);
  const propios = bultos.filter((bulto) => bulto.quien === quien);
  const ajenos = bultos.filter((bulto) => !debajo.has(bulto.quien));
  const suelo = propios.filter(({ contorno }) => estaDentro(contorno, en));
  const delante = ajenos.filter((otra) => suelo.length > 0 && suelo.every((suya) => noLaTapa(suya, otra)));
  return { propios, ajenos, delante: new Set(delante) };
}

/** Las piezas ajenas que pisa una línea. Hasta que sale de la suya, solo las que esta no tapa. */
function pisadas(desde: Punto, hasta: Punto, { propios, ajenos, delante }: Terreno): number {
  const largo = Math.hypot(hasta[0] - desde[0], hasta[1] - desde[1]);
  const recorrido = ampliar(cajaDe([desde, hasta]), 0.5);
  const alPaso = ajenos.filter(({ caja }) => sePisan(recorrido, caja));
  if (alPaso.length === 0) return 0;
  let sale = 0;
  const suyos = propios
    .flatMap(({ contorno }) => dentroDe(contorno, desde, hasta))
    .sort((a, b) => a[0] - b[0]);
  for (const [a, b] of suyos) if (a <= sale + 1e-6) sale = Math.max(sale, b);
  const pisa = new Set<string>();
  for (const bulto of alPaso) {
    if (pisa.has(bulto.quien)) continue;
    const cuenta = delante.has(bulto) ? 0 : sale;
    const tramos = dentroDe(bulto.contorno, desde, hasta);
    if (tramos.some(([a, b]) => (b - Math.max(a, cuenta)) * largo > 0.75)) pisa.add(bulto.quien);
  }
  return pisa.size;
}

/** Si la línea pasa rozando otra pieza: a menos de `aire` por un lado o por el otro. */
function pasaRozando({ desde, hasta }: Propuesta, terreno: Terreno, aire: number): boolean {
  const [dx, dy] = [hasta[0] - desde[0], hasta[1] - desde[1]];
  const largo = Math.hypot(dx, dy) || 1;
  const [ux, uy] = [(dx / largo) * aire, (dy / largo) * aire];
  return [1, -1].some((lado) => {
    // Junto a la pieza no se mira: al lado de un hilo siempre hay otra cosa.
    const sale: Punto = [desde[0] + ux * 3 - uy * lado, desde[1] + uy * 3 + ux * lado];
    return pisadas(sale, [hasta[0] - uy * lado, hasta[1] + ux * lado], terreno) > 0;
  });
}

/** Si hay una recta que deja un polígono a un lado y al otro lo que va de un punto a otro con `medio` de ancho. */
function alOtroLado(contorno: readonly Punto[], desde: Punto, hasta: Punto, medio: number): boolean {
  return contorno.some((p, i) => {
    const q = contorno[(i + 1) % contorno.length] ?? p;
    const [nx, ny] = [q[1] - p[1], p[0] - q[0]];
    const [largo, enElLado] = [Math.hypot(nx, ny), p[0] * nx + p[1] * ny];
    if (largo === 0) return false;
    const [a, b] = [desde[0] * nx + desde[1] * ny - enElLado, hasta[0] * nx + hasta[1] * ny - enElLado];
    // Todos los demás vértices de un polígono convexo quedan del mismo lado que uno cualquiera.
    const [r0, r1] = contorno[(i + 2) % contorno.length] ?? p;
    const suyo = Math.sign(r0 * nx + r1 * ny - enElLado);
    return suyo > 0 ? Math.max(a, b) < -medio * largo : Math.min(a, b) > medio * largo;
  });
}

/** Si una línea, con su borde blanco, pasa por encima de un polígono. */
function pasaPor(contorno: readonly Punto[], desde: Punto, hasta: Punto): boolean {
  const [dx, dy] = [hasta[0] - desde[0], hasta[1] - desde[1]];
  const largo = Math.hypot(dx, dy) || 1;
  let [menos, mas] = [Infinity, -Infinity];
  for (const [x, y] of contorno) {
    const lejos = ((x - desde[0]) * dy - (y - desde[1]) * dx) / largo;
    menos = Math.min(menos, lejos);
    mas = Math.max(mas, lejos);
  }
  return menos < MEDIO_HALO && mas > -MEDIO_HALO && !alOtroLado(contorno, desde, hasta, MEDIO_HALO);
}

/** Los textos que tacha una línea: los que cruza y aquel en el que cae su punto. */
export function tachados(desde: Punto, hasta: Punto, letras: readonly Suelto[], punto = PUNTO): number {
  if (letras.length === 0) return 0;
  const recorrido = ampliar(cajaDe([desde, hasta]), punto);
  let cuantos = 0;
  for (const { caja, contorno } of letras)
    if (
      sePisan(recorrido, caja) &&
      (pasaPor(contorno, desde, hasta) || estaDentro(contorno, desde) || hastaElla(desde, contorno) < punto)
    )
      cuantos += 1;
  return cuantos;
}

/** Si un punto no cae en ningún texto. Del que cae no sale ninguna línea sin tacharlo. */
export const fueraDe =
  (letras: readonly Suelto[], punto = PUNTO) =>
  (en: Punto): boolean =>
    tachados(en, en, letras, punto) === 0;

const cubre = (caja: Rectangulo, otro: Suelto): boolean =>
  sePisan(caja, otro.caja) && Math.abs(area(recortar(enPuntos(caja), otro.contorno))) > 0.5;

const tapaAlgo = ({ caja }: Propuesta, { bultos, sueltos }: Dibujado): boolean =>
  bultos.some((bulto) => cubre(caja, bulto)) || sueltos.some((suelto) => cubre(caja, suelto));

/** Las que tapa el nombre. La suya cuenta por tres: es la que hay que ver. */
function tapadas({ caja, ancla }: Propuesta, { bultos, sueltos }: Dibujado): number {
  const tapa = new Set<string>();
  for (const bulto of bultos) if (!tapa.has(bulto.quien) && cubre(caja, bulto)) tapa.add(bulto.quien);
  const encima = sueltos.filter((suelto) => cubre(caja, suelto)).length;
  return tapa.size + encima + (tapa.has(ancla.quien) ? 2 : 0);
}

/** Lo que hay de un punto a una caja: nunca es más que lo que hay hasta lo que encierra. */
const hastaLaCaja = ([x, y]: Punto, [x0, y0, x1, y1]: Rectangulo): number =>
  Math.max(x0 - x, x - x1, y0 - y, y - y1, 0);

/** Lo que hay de un punto al contorno de una pieza, si está fuera. */
function hastaElla([x, y]: Punto, contorno: readonly Punto[]): number {
  let menos = Infinity;
  contorno.forEach((p, i) => {
    const q = contorno[(i + 1) % contorno.length] ?? p;
    const [dx, dy] = [q[0] - p[0], q[1] - p[1]];
    const t = Math.min(1, Math.max(0, ((x - p[0]) * dx + (y - p[1]) * dy) / (dx * dx + dy * dy || 1)));
    menos = Math.min(menos, Math.hypot(x - p[0] - dx * t, y - p[1] - dy * t));
  });
  return menos;
}

/** Anclas de una pieza con las que se prueba, de las que mejor están: de primeras y cuando hay que mirar despacio. */
const PROBADAS = { deprisa: 14, despacio: 30 } as const;
/** Lo que cuesta que un punto caiga en un texto, que ya lo tacha. Todos los demás van antes. */
const EN_UN_TEXTO = 5;
/** Lo que vale, en renglones de línea, cada décima que un punto es peor que otro. */
const PEOR = 3;

/** Lo mira la primera vez que se pregunta por ello, y ya no vuelve a mirarlo. */
function unaVez<Cosa>(mirar: () => Cosa): () => Cosa {
  let visto: { readonly es: Cosa } | null = null;
  return () => (visto ??= { es: mirar() }).es;
}

/** Un sitio para un nombre y lo que estropea, que se mira según hace falta. */
interface Salida extends Propuesta {
  readonly visto: { pisa?: number; tapa?: number; tacha?: number; roza?: boolean; limpia?: boolean };
}

/** Un punto de una pieza y los sitios a los que se llega desde él. Nada de esto cambia con los demás nombres. */
interface Partida {
  readonly ancla: Ancla;
  /** Pegado a otra pieza no deja claro qué se nombra, y encima de un texto ya lo tacha. */
  readonly mala: () => number;
  /** Los que caben en la página, del menos feo al más feo. */
  readonly salidas: () => readonly Salida[];
  /** Lo mismo, mirando más despacio. */
  readonly muchas: () => readonly Salida[];
  readonly tacha: (una: Salida) => number;
  readonly pisa: (una: Salida) => number;
  readonly tapa: (una: Salida) => number;
  readonly roza: (una: Salida) => boolean;
  /** Que no estropea nada. */
  readonly limpia: (una: Salida) => boolean;
}

function partidaDe(pedido: Pedido, ancla: Ancla, dibujado: Dibujado): Partida {
  const { bultos, letras, pagina } = dibujado;
  const { alto, rumbo: antes } = pedido;
  const { en, quien } = ancla;
  const terreno = unaVez(() => terrenoDe(ancla, bultos));
  const enTexto = unaVez(() => !fueraDe(letras, pagina.punto)(en));
  const tacha = ({ visto, desde, hasta }: Salida): number =>
    (visto.tacha ??= tachados(desde, hasta, letras, pagina.punto));
  const pisa = ({ visto, desde, hasta }: Salida): number => (visto.pisa ??= pisadas(desde, hasta, terreno()));
  const tapa = (una: Salida): number => (una.visto.tapa ??= tapadas(una, dibujado));
  const roza = (una: Salida): boolean => (una.visto.roza ??= pasaRozando(una, terreno(), alto * 0.25));
  const haciaCada = (rumbos: readonly Rumbo[]): readonly Salida[] =>
    rumbos
      .flatMap((rumbo) => {
        const una = proponer(pedido, ancla, rumbo);
        if (!cabe(una, pagina)) return [];
        // Entre dos sitios parecidos, el que ya tenía: un nombre que salta distrae.
        const suya = rumbo.angulo === antes?.angulo && rumbo.lejos === antes.lejos;
        return [{ ...una, fea: una.fea - (suya ? QUEDARSE : 0), visto: {} }];
      })
      .sort((a, b) => a.fea - b.fea);
  return {
    ancla,
    mala: unaVez(() => {
      const alLado = bultos.reduce(
        (menos, bulto) =>
          hastaLaCaja(en, bulto.caja) >= menos || bulto.quien === quien || estaDentro(bulto.contorno, en)
            ? menos
            : Math.min(menos, hastaElla(en, bulto.contorno)),
        // A más de un alto de letra ya no se confunde con ella: no hace falta saber a cuánto está.
        alto,
      );
      return Math.max(0, 1 - alLado / alto) + (enTexto() ? EN_UN_TEXTO : 0);
    }),
    salidas: unaVez(() => haciaCada(RUMBOS)),
    muchas: unaVez(() => (enTexto() ? [] : haciaCada(DESPACIO))),
    tacha,
    pisa,
    tapa,
    roza,
    // Primero lo que menos cuesta mirar.
    limpia: (una) => (una.visto.limpia ??= !tapaAlgo(una, dibujado) && tacha(una) === 0 && pisa(una) === 0),
  };
}

/** Una partida con lo peor que es que las demás, contando ya los nombres que hay puestos. */
interface Elegida {
  readonly partida: Partida;
  readonly peor: number;
}

/** Los mejores puntos de una pieza. Uno pegado a donde ya llega otra línea tampoco deja claro qué se nombra. */
function despejadas(
  partidas: readonly Partida[],
  { alto }: Pedido,
  puestas: readonly Llamada[],
  cuantas: number,
): readonly Elegida[] {
  // Con uno solo no hay nada que comparar.
  if (partidas.length === 1) return partidas.map((partida) => ({ partida, peor: 0 }));
  return partidas
    .map((partida): Elegida => {
      const { en, peor = 0 } = partida.ancla;
      const otra = Math.min(...puestas.map(({ desde }) => Math.hypot(desde[0] - en[0], desde[1] - en[1])));
      return { partida, peor: peor + partida.mala() + Math.max(0, 1 - otra / (alto * 5)) };
    })
    .sort((a, b) => a.peor - b.peor)
    .slice(0, cuantas);
}

/** Los sitios de varios puntos juntos, del menos feo al más feo. */
function* porOrden(
  elegidas: readonly Elegida[],
  cuales: (partida: Partida) => readonly Salida[],
): Generator<{ readonly partida: Partida; readonly una: Salida; readonly fea: number }> {
  const filas = elegidas.map(({ partida, peor }) => ({
    partida,
    suyas: cuales(partida),
    aparte: peor * PEOR,
    va: 0,
  }));
  for (;;) {
    let primera: {
      readonly fila: (typeof filas)[number];
      readonly una: Salida;
      readonly fea: number;
    } | null = null;
    for (const fila of filas) {
      const una = fila.suyas[fila.va];
      if (una === undefined) continue;
      const fea = una.fea + fila.aparte;
      if (primera === null || fea < primera.fea) primera = { fila, una, fea };
    }
    if (primera === null) return;
    const { fila, una, fea } = primera;
    fila.va += 1;
    yield { partida: fila.partida, una, fea };
  }
}

const cerrar = (
  { pieza, rumbo, caja, desde, hasta }: Propuesta,
  defectos: Pick<Llamada, 'pisa' | 'tapa' | 'tacha'>,
): Llamada => ({ pieza, rumbo, caja, desde, hasta, ...defectos });
const LIMPIA = { pisa: 0, tapa: 0, tacha: 0 } as const;

/** Lo que hay que dejar entre un nombre y otro. */
const aireDe = ({ alto }: Pedido): number => alto * 0.35;

/** El mejor sitio para un nombre: uno que no pise, tape ni tache nada o, si no lo hay, el que menos. */
function colocarUna(
  pedido: Pedido,
  partidas: readonly Partida[],
  { pagina }: Dibujado,
  puestas: readonly Llamada[],
): Llamada | null {
  const aire = aireDe(pedido);
  const sinEstorbar = (una: Propuesta): boolean => puestas.every((otra) => convive(una, otra, aire));
  const { rumbo: antes } = pedido;
  if (antes !== undefined) {
    for (const { ancla, tacha, pisa, tapa } of partidas) {
      const misma: Salida = { ...proponer(pedido, ancla, antes), visto: {} };
      if (cabe(misma, pagina) && sinEstorbar(misma) && pisa(misma) + tapa(misma) + tacha(misma) === 0)
        return cerrar(misma, LIMPIA);
    }
  }
  let mejor: { readonly llamada: Llamada; readonly nota: number; readonly basta: boolean } | null = null;
  let vez = 0;
  for (const { partida, una, fea } of porOrden(
    despejadas(partidas, pedido, puestas, PROBADAS.deprisa),
    ({ salidas }) => salidas(),
  )) {
    if (mejor !== null && (fea >= mejor.nota || (vez > TANTEOS && mejor.basta))) break;
    vez += 1;
    const tacha = partida.tacha(una);
    const sinPisar = tacha * CUESTA.tachar + fea;
    if ((mejor !== null && sinPisar >= mejor.nota) || !sinEstorbar(una)) continue;
    const pisa = partida.pisa(una);
    const sinTapar = pisa * CUESTA.pisar + sinPisar;
    if (mejor !== null && sinTapar >= mejor.nota) continue;
    const tapa = partida.tapa(una);
    const roce = pisa === 0 && partida.roza(una) ? ROZAR : 0;
    if (pisa + tapa + tacha + roce === 0) return cerrar(una, LIMPIA);
    const nota = tapa * CUESTA.tapar + roce + sinTapar;
    if (mejor === null || nota < mejor.nota)
      mejor = { llamada: cerrar(una, { pisa, tapa, tacha }), nota, basta: pisa + tacha === 0 };
  }
  return mejor?.llamada ?? null;
}

const estropea = ({ pisa, tapa, tacha }: Llamada): boolean => pisa + tapa + tacha > 0;

/** El mejor de los sitios en los que un nombre no estropea nada, buscado más despacio. Puede no haber ninguno. */
function sinEstropear(
  pedido: Pedido,
  partidas: readonly Partida[],
  puestas: readonly Llamada[],
): Llamada | null {
  const aire = aireDe(pedido);
  const elegidas = despejadas(partidas, pedido, puestas, PROBADAS.despacio);
  for (const { partida, una } of porOrden(elegidas, ({ muchas }) => muchas()))
    if (partida.limpia(una) && puestas.every((otra) => convive(una, otra, aire))) return cerrar(una, LIMPIA);
  return null;
}

/** Las veces que se cambia el orden, como mucho, para que quepan todos. */
const VUELTAS = 3;

/** Lo que estropea un nombre. El que no se escribe es peor que cualquiera. */
const estropicio = (una: Llamada | null): number =>
  una === null ? 1e9 : una.tacha * CUESTA.tachar + una.pisa * CUESTA.pisar + una.tapa * CUESTA.tapar;

/**
 * Quien coloca los nombres en un dibujo, todos los que se le den a la vez. Si uno se queda sin un sitio limpio porque otro
 * se lo ha quitado, pasa delante y se empieza de nuevo. A los que aun así estropean algo se les busca sitio más despacio,
 * con los demás ya en el suyo, si no se pide que sea deprisa. El que no cabe de ninguna manera no se escribe.
 *
 * De cada nombre recuerda lo que ya ha mirado, y así probar con unos y con otros cuesta poco.
 */
export function colocadorDe(
  bultos: readonly Bulto[],
  pagina: Pagina,
  sueltos: readonly Suelto[] = [],
  letras: readonly Suelto[] = [],
  como: 'despacio' | 'deprisa' = 'despacio',
): (pedidos: readonly Pedido[]) => readonly Llamada[] {
  const dibujado: Dibujado = { bultos, sueltos, letras, pagina };
  const conocidas = new WeakMap<Pedido, readonly Partida[]>();
  const partidasDe = (pedido: Pedido): readonly Partida[] => {
    const partidas =
      conocidas.get(pedido) ?? pedido.anclas.map((ancla) => partidaDe(pedido, ancla, dibujado));
    conocidas.set(pedido, partidas);
    return partidas;
  };
  return (pedidos) => {
    let orden = [...pedidos];
    let mejor: readonly Llamada[] = [];
    let menosMala = Infinity;
    for (let vez = 0; vez < Math.min(VUELTAS, pedidos.length); vez += 1) {
      const puestas: Llamada[] = [];
      const sinSitio: Pedido[] = [];
      let nota = 0;
      for (const pedido of orden) {
        const llamada = colocarUna(pedido, partidasDe(pedido), dibujado, puestas);
        if (llamada !== null) puestas.push(llamada);
        if (llamada === null || estropea(llamada)) sinSitio.push(pedido);
        nota += estropicio(llamada);
      }
      if (nota < menosMala) [mejor, menosMala] = [puestas, nota];
      if (sinSitio.length === 0) break;
      orden = [...sinSitio, ...orden.filter((pedido) => !sinSitio.includes(pedido))];
    }
    if (como === 'deprisa') return mejor;
    for (const pedido of pedidos) {
      const suya = mejor.find(({ pieza }) => pieza === pedido.pieza);
      if (suya !== undefined && !estropea(suya)) continue;
      const otras = mejor.filter((una) => una !== suya);
      const limpia = sinEstropear(pedido, partidasDe(pedido), otras);
      if (limpia !== null) mejor = [...otras, limpia];
    }
    return mejor;
  };
}

/** Lo mismo, para una sola vez. */
export const colocar = (
  pedidos: readonly Pedido[],
  ...dibujo: Parameters<typeof colocadorDe>
): readonly Llamada[] => colocadorDe(...dibujo)(pedidos);

/** Cuál de las iguales tiene ese punto: la menor de las que lo encierran o, si no, la más cercana. */
export function duenoDe(pieza: IdPieza, en: Punto, bultos: readonly Bulto[]): string {
  const suyos = bultos.filter((bulto) => bulto.pieza === pieza);
  const lejos = ({ caja: [x0, y0, x1, y1] }: Bulto): number =>
    Math.hypot(en[0] - (x0 + x1) / 2, en[1] - (y0 + y1) / 2);
  const dentro = suyos.filter(({ contorno }) => estaDentro(contorno, en));
  const [cual] = (dentro.length > 0 ? dentro : suyos).toSorted((a, b) => lejos(a) - lejos(b));
  return cual?.quien ?? pieza;
}

/** Lo mismo, con unas piezas corridas de su sitio: cada una, la parte que le toque. */
export const llevados = (
  bultos: readonly Bulto[],
  partes: ReadonlyMap<string, number> = new Map(),
  [dx, dy]: Punto,
): readonly Bulto[] =>
  bultos.map((bulto) => {
    const parte = partes.get(bulto.quien);
    if (parte === undefined) return bulto;
    // En la mano ya no está donde estaba, y no se sabe qué tiene delante.
    const { sitio: _, ...suyo } = bulto;
    const contorno = bulto.contorno.map(([x, y]): Punto => [x + dx * parte, y + dy * parte]);
    return { ...suyo, contorno, caja: cajaDe(contorno) };
  });
