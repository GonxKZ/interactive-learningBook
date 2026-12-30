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

function ponerlos(solidos: readonly Solido[], despiece: number): readonly Puesto[] {
  const turnos = turnosDe(solidos);
  return solidos.flatMap((solido) => {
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

/** Cuando de esos no se ve ninguno: la cara de arriba entera, mirada más de cerca, y las de los lados. */
const APURANDO = [0.5, 0.35, 0.65, 0.2, 0.8, 0.05, 0.95] as const;

/** Los puntos de las caras de los lados que miran hacia el ojo. Solo de una caja suelta: lo demás no tiene lados. */
function puntosDeLado(puesto: Puesto, ojo: V3): readonly V3[] {
  const { solido, desde, hasta, giro, en } = puesto;
  if (solido.forma !== 'caja' || solido.copias !== undefined) return [];
  const local = giro === null ? resta(ojo, en) : girar(resta(ojo, en), alReves(giro));
  return ([0, 2] as const).flatMap((k) => {
    const borde = local[k] > hasta[k] ? hasta[k] : local[k] < desde[k] ? desde[k] : null;
    if (borde === null) return [];
    const otro = k === 0 ? 2 : 0;
    return APURANDO.flatMap((f) =>
      [0.5, 0.15, 0.85].map((alto): V3 => {
        const p: [number, number, number] = [0, 0, 0];
        p[k] = borde;
        p[otro] = mezcla(desde[otro], hasta[otro], f);
        p[1] = mezcla(desde[1], hasta[1], alto);
        return p;
      }),
    );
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

/** Los puntos de una pieza que se ven y a los que puede llegar una línea, por la cara de arriba. */
export function anclasDe(
  pieza: IdPieza,
  solidos: readonly Solido[],
  despiece: number,
  mirada: Mirada,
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
  if (aLaPrimera.length > 0) return aLaPrimera;
  return repartidos.flatMap(({ puesto }) => {
    const deArriba = APURANDO.flatMap((fx) => APURANDO.map((fz) => puntoDeArriba(puesto, fx, fz)));
    return [...deArriba, ...puntosDeLado(puesto, ojo)].flatMap((local, i) =>
      anclaEn(puesto, local, 0.5 + i / 100),
    );
  });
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
 * Lo que cuesta tachar un texto. Más que cualquier rodeo, y menos que tapar una pieza con el nombre: por eso, a partir de
 * tres, da igual cuántos sean.
 */
const TACHAR = 30;
const DE_SOBRA = 3;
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
}

interface Propuesta extends Omit<Llamada, 'pisa' | 'tapa' | 'tacha'> {
  readonly ancla: Ancla;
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
    fea:
      Math.abs(lejos) * (lejos < 0 ? 1.4 : 1) + (dy > 1e-9 ? 0.7 : 0) + dx ** 4 * 1.2 + (ancla.peor ?? 0) * 3,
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
function roza({ desde, hasta }: Propuesta, terreno: Terreno, aire: number): boolean {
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

const cubre = (caja: Rectangulo, otro: Suelto): boolean =>
  sePisan(caja, otro.caja) && Math.abs(area(recortar(enPuntos(caja), otro.contorno))) > 0.5;

/** Las que tapa el nombre. La suya cuenta por tres: es la que hay que ver. */
function tapadas({ caja, ancla }: Propuesta, { bultos, sueltos }: Dibujado): number {
  const tapa = new Set<string>();
  for (const bulto of bultos) if (!tapa.has(bulto.quien) && cubre(caja, bulto)) tapa.add(bulto.quien);
  const encima = sueltos.filter((suelto) => cubre(caja, suelto)).length;
  return tapa.size + encima + (tapa.has(ancla.quien) ? 2 : 0);
}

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

/** Un punto pegado a otra pieza, o a donde ya llega otra línea, no deja claro qué se nombra. */
function despejadas(
  { anclas, alto }: Pedido,
  { bultos, letras }: Pick<Dibujado, 'bultos' | 'letras'>,
  puestas: readonly Llamada[],
  { punto }: Pagina,
  cuantas: number = PROBADAS.deprisa,
): readonly Ancla[] {
  const medidas = anclas.map((ancla) => {
    const { en, quien, peor = 0 } = ancla;
    const alLado = bultos.reduce(
      (menos, bulto) =>
        bulto.quien === quien || estaDentro(bulto.contorno, en)
          ? menos
          : Math.min(menos, hastaElla(en, bulto.contorno)),
      Infinity,
    );
    const otra = Math.min(...puestas.map(({ desde }) => Math.hypot(desde[0] - en[0], desde[1] - en[1])));
    const enTexto = tachados(en, en, letras, punto) > 0 ? EN_UN_TEXTO : 0;
    return {
      ...ancla,
      peor: peor + Math.max(0, 1 - alLado / alto) + Math.max(0, 1 - otra / (alto * 5)) + enTexto,
    };
  });
  return medidas.toSorted((a, b) => a.peor - b.peor).slice(0, cuantas);
}

const cerrar = (una: Propuesta, defectos: Pick<Llamada, 'pisa' | 'tapa' | 'tacha'>): Llamada => {
  const { ancla: _, fea: __, ...llamada } = una;
  return { ...llamada, ...defectos };
};
const LIMPIA = { pisa: 0, tapa: 0, tacha: 0 } as const;

/** El mejor sitio para un nombre: uno que no pise, tape ni tache nada o, si no lo hay, el que menos. */
function colocarUna(
  pedido: Pedido,
  dibujado: Dibujado,
  pagina: Pagina,
  puestas: readonly Llamada[],
): Llamada | null {
  const { bultos, letras } = dibujado;
  const aire = pedido.alto * 0.35;
  const vale = (una: Propuesta): boolean =>
    cabe(una, pagina) && puestas.every((otra) => convive(una, otra, aire));
  const { rumbo: antes, anclas } = pedido;
  if (antes !== undefined) {
    for (const ancla of anclas) {
      const misma = proponer(pedido, ancla, antes);
      const { desde, hasta } = misma;
      const libre = vale(misma) && pisadas(desde, hasta, terrenoDe(ancla, bultos)) === 0;
      if (libre && tapadas(misma, dibujado) === 0 && tachados(desde, hasta, letras, pagina.punto) === 0)
        return cerrar(misma, LIMPIA);
    }
  }
  const propuestas = (anclas.length > 1 ? despejadas(pedido, dibujado, puestas, pagina) : anclas)
    .flatMap((ancla) =>
      RUMBOS.flatMap((rumbo) => {
        const una = proponer(pedido, ancla, rumbo);
        if (!cabe(una, pagina)) return [];
        // Entre dos sitios parecidos, el que ya tenía: un nombre que salta distrae.
        const suya = rumbo.angulo === antes?.angulo && rumbo.lejos === antes.lejos;
        return [suya ? { ...una, fea: una.fea - QUEDARSE } : una];
      }),
    )
    .sort((a, b) => a.fea - b.fea);
  const terrenos = new Map<Ancla, Terreno>();
  const bajo = (ancla: Ancla): Terreno => {
    const terreno = terrenos.get(ancla) ?? terrenoDe(ancla, bultos);
    terrenos.set(ancla, terreno);
    return terreno;
  };
  let mejor: { readonly llamada: Llamada; readonly nota: number; readonly basta: boolean } | null = null;
  for (const [vez, una] of propuestas.entries()) {
    if (mejor !== null && (una.fea >= mejor.nota || (vez > TANTEOS && mejor.basta))) break;
    // Pisar es peor que tapar, tapar es peor que tachar, y cualquiera de las tres, peor que quedar feo.
    const tacha = tachados(una.desde, una.hasta, letras, pagina.punto);
    const deBase = Math.min(tacha, DE_SOBRA) * TACHAR + una.fea;
    if ((mejor !== null && deBase >= mejor.nota) || !vale(una)) continue;
    const pisa = pisadas(una.desde, una.hasta, bajo(una.ancla));
    if (mejor !== null && pisa * 1e4 + deBase >= mejor.nota) continue;
    const tapa = tapadas(una, dibujado);
    const roce = pisa === 0 && roza(una, bajo(una.ancla), pedido.alto * 0.25) ? ROZAR : 0;
    if (pisa + tapa + tacha + roce === 0) return cerrar(una, LIMPIA);
    const nota = pisa * 1e4 + tapa * 1e2 + roce + deBase;
    if (mejor === null || nota < mejor.nota)
      mejor = { llamada: cerrar(una, { pisa, tapa, tacha }), nota, basta: pisa + tacha === 0 };
  }
  return mejor?.llamada ?? null;
}

const estropea = ({ pisa, tapa, tacha }: Llamada): boolean => pisa + tapa + tacha > 0;

/** El mejor de los sitios en los que un nombre no estropea nada, buscado más despacio. Puede no haber ninguno. */
function sinEstropear(
  pedido: Pedido,
  dibujado: Dibujado,
  pagina: Pagina,
  puestas: readonly Llamada[],
): Llamada | null {
  const { bultos, letras } = dibujado;
  const aire = pedido.alto * 0.35;
  let mejor: Propuesta | null = null;
  for (const ancla of despejadas(pedido, dibujado, puestas, pagina, PROBADAS.despacio)) {
    if (tachados(ancla.en, ancla.en, letras, pagina.punto) > 0) continue;
    const terreno = terrenoDe(ancla, bultos);
    for (const rumbo of DESPACIO) {
      const una = proponer(pedido, ancla, rumbo);
      if (mejor !== null && una.fea >= mejor.fea) continue;
      const limpia =
        cabe(una, pagina) &&
        tachados(una.desde, una.hasta, letras, pagina.punto) === 0 &&
        puestas.every((otra) => convive(una, otra, aire)) &&
        pisadas(una.desde, una.hasta, terreno) === 0 &&
        tapadas(una, dibujado) === 0;
      if (limpia) mejor = una;
    }
  }
  return mejor === null ? null : cerrar(mejor, LIMPIA);
}

/** Las veces que se cambia el orden, como mucho, para que quepan todos. */
const VUELTAS = 3;

/**
 * Coloca todos los nombres a la vez. Si uno se queda sin un sitio limpio porque otro se lo ha quitado, pasa delante y
 * se empieza de nuevo. A los que aun así estropean algo se les busca sitio más despacio, con los demás ya en el suyo. El
 * que no cabe de ninguna manera no se escribe.
 */
export function colocar(
  pedidos: readonly Pedido[],
  bultos: readonly Bulto[],
  pagina: Pagina,
  sueltos: readonly Suelto[] = [],
  letras: readonly Suelto[] = [],
): readonly Llamada[] {
  const dibujado = { bultos, sueltos, letras };
  let orden = [...pedidos];
  let mejor: readonly Llamada[] = [];
  let menosMala = Infinity;
  for (let vez = 0; vez < Math.min(VUELTAS, pedidos.length); vez += 1) {
    const puestas: Llamada[] = [];
    const sinSitio: Pedido[] = [];
    let nota = 0;
    for (const pedido of orden) {
      const llamada = colocarUna(pedido, dibujado, pagina, puestas);
      if (llamada !== null) puestas.push(llamada);
      if (llamada === null || estropea(llamada)) sinSitio.push(pedido);
      nota += llamada === null ? 1e6 : llamada.pisa * 1e3 + llamada.tapa + llamada.tacha / 10;
    }
    if (nota < menosMala) [mejor, menosMala] = [puestas, nota];
    if (sinSitio.length === 0) break;
    orden = [...sinSitio, ...orden.filter((pedido) => !sinSitio.includes(pedido))];
  }
  for (const pedido of pedidos) {
    const suya = mejor.find(({ pieza }) => pieza === pedido.pieza);
    if (suya !== undefined && !estropea(suya)) continue;
    const otras = mejor.filter((una) => una !== suya);
    const limpia = sinEstropear(pedido, dibujado, pagina, otras);
    if (limpia !== null) mejor = [...otras, limpia];
  }
  return mejor;
}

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
