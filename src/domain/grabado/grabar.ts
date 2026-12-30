/**
 * La estampa: un montaje en reposo, grabado en SVG al construir la página.
 *
 * Es lo que se ve antes de que llegue nada más, lo que se imprime y lo que queda sin JavaScript. Pinta de atrás
 * hacia delante: cada cuerpo tapa con papel lo que tiene detrás y encima lleva su contorno, su rayado y sus
 * aristas. Los cuerpos que no se tapan entre sí van juntos en la misma capa, y así una plancha de mil piezas
 * cabe en unas docenas de trazos.
 */
import { LUZ } from '../montaje/camara.ts';
import type { Impreso, Montaje, Solido, V3 } from '../montaje/montaje.ts';
import { partir } from './convexos.ts';
import type { Convexo } from './convexos.ts';
import type { Cara, Cuerpo, Letra, Redondo } from './cuerpos.ts';
import { cuerposDe } from './cuerpos.ts';
import { porDelante, sombraPorDelante } from './delante.ts';
import type { Camara, Punto } from './geometria.ts';
import {
  area,
  camaraDeEstampa,
  dentroDe,
  estaDelante,
  estaDentro,
  desdeElOjo,
  envolvente,
  girar,
  haciaElMundo,
  mas,
  proyectar,
  punto,
  recortar,
  sinGirar,
  unidad,
} from './geometria.ts';
import { HUECO, huecoDe } from './hueco.ts';
import {
  colorDeLetraEnCss,
  colorDelHuecoEnCss,
  LINEA_BASE,
  LUZ_CON_HUECO,
  tamanoDeLetra,
  TINTE_DE_LA_LUZ,
} from './letra.ts';
import { capas } from './orden.ts';
import type { Trozo } from './orden.ts';
import {
  aristaPara,
  CONTORNO,
  lineasPara,
  TINTAS,
  tonoDeLuz,
  tonoFinal,
  TONO_DE_CRUCE,
  TONO_MAXIMO,
} from './rayado.ts';
import { altoDeLosRenglones } from './renglones.ts';
import { sinLoTapado, sinMotas } from './visibles.ts';

export interface Estampa {
  readonly svg: string;
  readonly ancho: number;
  readonly alto: number;
  /** Líneas que lleva. */
  readonly trazos: number;
  /** Contorno de todo lo dibujado, en puntos, para que el texto lo rodee. */
  readonly silueta: readonly Punto[];
  /** La sombra que echa en la página al despegarse de ella, en décimas de punto: la de los cuerpos grandes, sin detalle. */
  readonly sombra: string;
}

/** Líneas del mismo tono, juntas. Su grosor depende del tema, así que lo decide la hoja de estilos. */
type Manojos = Map<string, string[]>;

/** Las coordenadas van en décimas de punto, enteras y relativas: la mitad de letras para el mismo dibujo. */
const DECIMAS = 10;
const decima = (n: number): number => Math.round(n * DECIMAS);
const par = (x: number, y: number): string => (y < 0 ? `${x}${y}` : `${x} ${y}`);

function camino(puntos: readonly Punto[]): string {
  let [x, y] = [0, 0];
  return puntos
    .map((p, i) => {
      const [nx, ny] = [decima(p[0]), decima(p[1])];
      const trozo =
        i === 0 ? `M${par(nx, ny)}` : `${i === 1 ? 'l' : nx - x < 0 ? '' : ' '}${par(nx - x, ny - y)}`;
      [x, y] = [nx, ny];
      return trozo;
    })
    .join('');
}
const cerrado = (puntos: readonly Punto[]): string => (puntos.length === 0 ? '' : `${camino(puntos)}z`);
const linea = (...puntos: readonly Punto[]): string => camino(puntos);

function juntar<Clave>(donde: Map<Clave, string[]>, clave: Clave, d: string): void {
  const lista = donde.get(clave);
  if (lista === undefined) donde.set(clave, [d]);
  else lista.push(d);
}

function apuntar(manojos: Manojos, tono: number, separacion: number, d: string, oscurece = false): void {
  juntar(
    manojos,
    `${oscurece ? 'r s' : 'r'}|${Math.round(tono * 25) / 25}|${Math.round(separacion * 4) / 4}`,
    d,
  );
}

/** Por debajo de este tono la cara es papel limpio, en los dos temas. El motor deja de rayar en el mismo sitio. */
const SIN_RAYAS = 0.015;
/** Lo que ocupa cada línea en oscuro, respecto a lo que se separan. Es la cuenta de la hoja de estilos y la del motor. */
const grosorEnOscuro = (tono: number): number => Math.min(0.42, Math.max(0.015, 0.4 - tono * 0.62));

/** Junta tramos que se pisan, para que dos sombras superpuestas no dibujen dos veces la misma línea. */
function unir(tramos: readonly (readonly [number, number])[]): readonly (readonly [number, number])[] {
  const salida: [number, number][] = [];
  for (const [a, b] of [...tramos].sort((x, y) => x[0] - y[0])) {
    const ultimo = salida.at(-1);
    if (ultimo !== undefined && a <= ultimo[1]) ultimo[1] = Math.max(ultimo[1], b);
    else salida.push([a, b]);
  }
  return salida;
}

/**
 * Dibuja las líneas de una cara. Se cuentan desde su centro, y cada una mira cuánto ocupa el papel justo donde cae:
 * en una pieza larga vista de lado, al fondo hay menos líneas que delante y ninguna aparece de golpe.
 */
function rayarCara(
  c: Camara,
  cara: Cara,
  tono: number,
  manojos: Manojos,
  /** Lo que se ve de ella: entera, o los trozos que asoman. */
  contornos: readonly (readonly Punto[])[],
  sombras: readonly (readonly Punto[])[],
  /** Lo redondo no lleva nunca una segunda serie de líneas: se raya con anillos. */
  enAnillos: boolean,
): void {
  if (contornos.every((contorno) => Math.abs(area(contorno)) < 6)) return;
  const deLado = Math.abs(cara.normal[1]) < 0.7;
  const centro = mas(mas(cara.origen, cara.u, cara.mideU / 2), cara.v, cara.mideV / 2);
  const serie = (
    u: V3,
    v: V3,
    ancho: number,
    hondo: number,
    t: number,
    zonas: readonly (readonly Punto[])[] | null,
    /** Oscurece lo que ya está rayado. En oscuro, donde la línea es la luz, no se imprime. */
    oscurece = false,
  ): void => {
    if (t < SIN_RAYAS || hondo <= 0) return;
    const en = (alLargo: number, reparto: number): Punto =>
      proyectar(c, mas(mas(centro, u, alLargo), v, reparto));
    /** Puntos de la estampa que separan dos líneas que distan una unidad, medidos en ese sitio de la cara. */
    const puntosEn = (reparto: number): number => {
      const [o, a, b] = [en(0, reparto), en(ancho * 0.01, reparto), en(0, reparto + hondo * 0.01)];
      const [ux, uy] = [a[0] - o[0], a[1] - o[1]];
      return Math.abs(ux * (b[1] - o[1]) - uy * (b[0] - o[0])) / (Math.hypot(ux, uy) || 1) / (hondo * 0.01);
    };
    const mayor = Math.max(puntosEn(-hondo / 2), puntosEn(hondo / 2));
    if (!(mayor > 0)) return;
    const fino = lineasPara(mayor).paso / 2;
    const mitad = Math.floor(hondo / 2 / fino + 1e-6);
    if (mitad > 600) return;
    for (let i = -mitad; i <= mitad; i += 1) {
      const reparto = i * fino;
      const { paso, nuevas, separacion } = lineasPara(puntosEn(reparto));
      const vez = reparto / paso;
      const gruesa = Math.abs(vez - Math.round(vez)) < 1e-6;
      if (!gruesa && Math.abs(vez * 2 - Math.round(vez * 2)) > 1e-6) continue;
      const altura = reparto / hondo + 0.5;
      // La luz se va perdiendo hacia el pie de las paredes.
      const pie = zonas === null && deLado ? 0.08 * (1 - altura) : 0;
      const s = (separacion / (1 + nuevas)) * (gruesa ? 1 : nuevas);
      // En oscuro la línea es la luz: la que en claro sería un pelo es la más gruesa.
      if (s * Math.max(t + pie, oscurece ? 0 : grosorEnOscuro(t + pie)) < 0.1) continue;
      const [a, b] = [en(-ancho / 2, reparto), en(ancho / 2, reparto)];
      const tramos = (zonas ?? contornos).flatMap((zona) => dentroDe(zona, a, b));
      const m = (k: number): Punto => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      for (const [entra, sale] of unir(tramos))
        apuntar(manojos, t + pie, s, linea(m(entra), m(sale)), oscurece);
    }
  };
  serie(cara.u, cara.v, cara.mideU, cara.mideV, Math.min(TONO_MAXIMO, tono), null);
  const cruce = tono - TONO_DE_CRUCE;
  if (cruce > 0.02 && !enAnillos) serie(cara.v, cara.u, cara.mideV, cara.mideU, cruce * 0.9, null, true);
  if (sombras.length === 0) return;
  serie(cara.u, cara.v, cara.mideU, cara.mideV, Math.min(TONO_MAXIMO, tono + 0.27), sombras, true);
  serie(cara.v, cara.u, cara.mideV, cara.mideU, 0.12 + Math.max(0, tono - 0.15) * 0.9, sombras, true);
}

/**
 * El borde de un trozo que asoma, o de un tramo de hilo: lo que es silueta del cuerpo lleva su contorno, y por donde
 * entra en el otro, una línea fina. Donde el cuerpo sigue en otro trozo suyo no hay ninguna.
 */
function filosDe(
  c: Camara,
  { cuerpo, siluetas }: Trozo,
  hermanos: readonly Trozo[],
): { readonly alAire: readonly string[]; readonly enElCorte: readonly string[] } {
  const enteras = cuerpo.convexos.map(({ caras }) => envolvente(caras.flat().map((p) => proyectar(c, p))));
  const [alAire, enElCorte]: [string[], string[]] = [[], []];
  for (const silueta of siluetas) {
    const giro = Math.sign(area(silueta));
    silueta.forEach((a, i) => {
      const b = silueta[(i + 1) % silueta.length] ?? a;
      const largo = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (largo < 1e-6) return;
      const fuera: Punto = [((b[1] - a[1]) / largo) * giro * 0.4, (-(b[0] - a[0]) / largo) * giro * 0.4];
      const alLado: Punto = [(a[0] + b[0]) / 2 + fuera[0], (a[1] + b[1]) / 2 + fuera[1]];
      if (hermanos.some((otro) => otro.siluetas.some((suya) => estaDentro(suya, alLado)))) return;
      const enElBorde = !enteras.some((entera) => estaDentro(entera, alLado));
      (enElBorde ? alAire : enElCorte).push(linea(a, b));
    });
  }
  return { alAire, enElCorte };
}

const PARTES = 10;

/** Un sitio del costado de algo redondo, y hacia dónde mira ahí. */
interface EnElCostado {
  readonly sitio: Punto;
  readonly normal: V3;
}

/** La mitad que se ve de un anillo, de un borde al otro. En uno que no se ve no hay nada. */
function mediaVuelta(
  c: Camara,
  { base, giro, semi, alto, esfera }: Redondo,
  h: number,
): readonly EnElCostado[] {
  // Con cada eje medido en veces su radio, la base es un círculo de radio uno y la esfera, una bola.
  const hastaElOjo = sinGirar(mas(c.ojo, base, -1), giro);
  const medio = esfera ? alto / 2 : 1;
  const latitud = esfera ? h / medio - 1 : 0;
  const ancho = Math.sqrt(Math.max(0, 1 - latitud * latitud));
  const [ex, ey, ez] = [hastaElOjo[0] / semi[0], hastaElOjo[1] / medio - 1, hastaElOjo[2] / semi[1]];
  const lejos = Math.hypot(ex, ez);
  const justo = (1 - latitud * ey) / (ancho * lejos || 1e-9);
  if (justo >= 1) return [];
  const mitad = Math.acos(Math.max(-1, justo));
  const frente = Math.atan2(ez, ex);
  return Array.from({ length: PARTES + 1 }, (_, k) => {
    const a = frente - mitad + (2 * mitad * k) / PARTES;
    const [x, z] = [Math.cos(a) * ancho, Math.sin(a) * ancho];
    return {
      sitio: proyectar(c, mas(base, girar([x * semi[0], h, z * semi[1]], giro))),
      normal: unidad(girar([x / semi[0], latitud / medio, z / semi[1]], giro)),
    };
  });
}

/** Lo redondo se raya con anillos, y cada anillo engorda hacia la sombra. */
function rayarRedondo(
  c: Camara,
  { material, solido }: Cuerpo,
  redondo: Redondo,
  manojos: Manojos,
  ventanas: readonly (readonly Punto[])[] | null,
): { readonly costado: readonly Punto[]; readonly lleno: readonly Punto[] } {
  const { base, giro, alto, lleno } = redondo;
  const anillo = (h: number): readonly Punto[] => mediaVuelta(c, redondo, h).map(({ sitio }) => sitio);
  const enElEje = (h: number): Punto => proyectar(c, mas(base, girar([0, h, 0], giro)));
  const [abajo, arriba] = [enElEje(0), enElEje(alto)];
  const puntos = Math.hypot(arriba[0] - abajo[0], arriba[1] - abajo[1]) / alto;
  if (puntos * alto > 3) {
    const tinta = TINTAS[material];
    const { paso, nuevas, separacion } = lineasPara(puntos);
    const lineas = Math.min(400, Math.floor((alto / paso) * 2));
    for (let i = 1; i < lineas; i += 1) {
      const vuelta = mediaVuelta(c, redondo, (i / 2) * paso);
      const s = (separacion / (1 + nuevas)) * (i % 2 === 1 ? nuevas : 1);
      for (let k = 0; k < PARTES; k += 2) {
        const [a, m, b] = [vuelta[k], vuelta[k + 1], vuelta[k + 2]];
        if (a === undefined || m === undefined || b === undefined) continue;
        const tono = Math.min(TONO_MAXIMO, tonoFinal(tonoDeLuz(desdeElOjo(c, m.normal)), tinta, solido.tono));
        for (const d of enVentanas(ventanas, [a.sitio, m.sitio, b.sitio])) apuntar(manojos, tono, s, d);
      }
    }
  }
  if (redondo.esfera) return { costado: [], lleno: [] };
  return {
    costado: [...anillo(0), ...anillo(alto).toReversed()],
    lleno: lleno > 0.01 ? [...anillo(0), ...anillo(alto * lleno).toReversed()] : [],
  };
}

/** Lo que cae de una línea quebrada dentro de unas ventanas. Sin ventanas, entera. */
function enVentanas(
  ventanas: readonly (readonly Punto[])[] | null,
  puntos: readonly Punto[],
): readonly string[] {
  if (ventanas === null) return [linea(...puntos)];
  return ventanas.flatMap((ventana) =>
    puntos.slice(1).flatMap((b, i) => {
      const a = puntos[i] ?? b;
      const en = (t: number): Punto => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
      return dentroDe(ventana, a, b).map(([entra, sale]) => linea(en(entra), en(sale)));
    }),
  );
}

/** Las aristas que comparten dos de las caras que se ven, que no son silueta, seguidas mientras se pueda. */
function deDentro(caras: readonly (readonly Punto[])[]): readonly string[] {
  const vistas = new Set<string>();
  const trazos: Punto[][] = [];
  for (const esquinas of caras) {
    esquinas.forEach((a, i) => {
      const b = esquinas[(i + 1) % esquinas.length] ?? a;
      vistas.add(linea(a, b));
      if (!vistas.has(linea(b, a))) return;
      const [enA, enB] = [linea(a), linea(b)];
      const seguido = trazos.find((trazo) => [enA, enB].includes(linea(...trazo.slice(-1))));
      if (seguido === undefined) trazos.push([a, b]);
      else seguido.push(linea(...seguido.slice(-1)) === enA ? b : a);
    });
  }
  return trazos.map((trazo) => linea(...trazo));
}

/** Lo que ocupa menos que esta parte del cuerpo mayor no se nota en la sombra que echa el dibujo entero. */
const PEQUENO = 0.05;
/** Lo repetido que ocupa menos que esto, en puntos cuadrados, no echa sombra: serían motas, y pesan. */
const SIN_SOMBRA = 40;

/** Las sombras que otros cuerpos echan sobre una cara que mira hacia arriba. */
function sombrasEn(
  c: Camara,
  cara: Cara,
  dueno: Cuerpo,
  cuerpos: readonly Cuerpo[],
  luz: V3,
  contornos: readonly (readonly Punto[])[],
): readonly (readonly Punto[])[] {
  if (cara.normal[1] < 0.95 || luz[1] <= 0.05) return [];
  const y = cara.origen[1];
  if (contornos.every((contorno) => Math.abs(area(contorno)) < 300)) return [];
  return cuerpos.flatMap((otro) => {
    if (otro === dueno || otro.material === 'vidrio') return [];
    const alturas = otro.vertices.map((v) => v[1]);
    if (Math.max(...alturas) < y + 1e-3) return [];
    // Lo que está más abajo no da sombra aquí, pero lo que asoma por encima, sí.
    const asoma =
      Math.min(...alturas) >= y - 1e-3
        ? otro.convexos
        : otro.convexos.flatMap(
            (convexo) => partir(convexo, { normal: [0, 1, 0], lejos: y }, 1e-3).fuera ?? [],
          );
    // Trozo a trozo: por la ventana de un papel pasa la luz.
    return asoma.flatMap(({ caras }: Convexo) => {
      const zona = envolvente(
        caras.flatMap((una) => {
          const caida = una.map((v) => mas(v, luz, -(v[1] - y) / luz[1]));
          return sombraPorDelante(c, caida).map((p) => proyectar(c, p));
        }),
      );
      return contornos
        .map((contorno) => recortar(contorno, zona))
        .filter((queda) => queda.length > 2 && Math.abs(area(queda)) > 2);
    });
  });
}

/** Lo que mide el lado corto de una cara en la estampa: el de un rectángulo con su área y su perímetro. */
function ladoCorto(esquinas: readonly Punto[]): number {
  const perimetro = esquinas.reduce((n, p, i) => {
    const q = esquinas[(i + 1) % esquinas.length] ?? p;
    return n + Math.hypot(q[0] - p[0], q[1] - p[1]);
  }, 0);
  return (4 * Math.abs(area(esquinas))) / (perimetro || 1);
}

const enTexto = (texto: string): string =>
  texto.replace(
    /[&<>"]/gu,
    (letra) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[letra] ?? letra,
  );

/** Lo que ocupa hacia dentro el borde de una pieza, en puntos. */
const BORDE = 0.7;
/** De la mitad del renglón a la línea en la que se apoya la letra. Va en letras: si una se agranda, la línea baja con ella. */
const APOYO = `${(LINEA_BASE / tamanoDeLetra(1)).toFixed(4)}em`;

interface ComoSeImprime {
  readonly caras: readonly Cara[];
  /** Por dónde asoma la pieza, si no se ve entera. */
  readonly ventanas: readonly (readonly Punto[])[] | null;
  /** La que lleva la pieza. */
  readonly luz: number;
  readonly solido: Solido;
  readonly enQueAnchuras: OpcionesDeEstampa['enQueAnchuras'] | undefined;
  readonly topeDe: OpcionesDeEstampa['topeDe'] | undefined;
}

/**
 * Letra impresa en una superficie, con la inclinación que toma ahí. La de una cara que no se ve no se imprime. En una
 * pieza encendida cambia de color para que se lea, también la de acento, que sería del color de la pieza. El trazo es el
 * hueco que deja en el rayado, más estrecho si al lado está el borde de la pieza.
 */
function letrero(
  c: Camara,
  letra: Letra,
  { caras, ventanas, luz, solido, enQueAnchuras, topeDe }: ComoSeImprime,
): string {
  const { impreso, centro, derecha, abajo, normal, extremos } = letra;
  if (punto(normal, mas(c.ojo, centro, -1)) <= 0) return '';
  const [o, x, z] = [
    proyectar(c, centro),
    proyectar(c, mas(centro, derecha, 0.01)),
    proyectar(c, mas(centro, abajo, 0.01)),
  ];
  if (ventanas !== null && !ventanas.some((ventana) => estaDentro(ventana, o))) return '';
  const m = [x[0] - o[0], x[1] - o[1], z[0] - o[0], z[1] - o[1]].map((n) => Math.round(n * 1e4) / 1e4);
  const [ax = 0, ay = 0, bx = 0, by = 0] = m;
  const [aLoAncho, aLoAlto] = [Math.hypot(ax, ay) * 100, Math.hypot(bx, by) * 100];
  if (aLoAncho < 3) return '';
  const medio = mas([0, 0, 0], abajo, 0.5);
  const ver = (p: V3): Punto | null => (estaDelante(c, p) ? proyectar(c, p) : null);
  const seVe = enQueAnchuras?.(
    altoDeLosRenglones(ver, { extremos, derecha, medio }),
    topeDe?.(solido, impreso) ?? 1,
  );
  if (seVe === null) return '';
  const { desde, entero, crece } = seVe ?? { desde: 0, entero: 0, crece: 1 };
  const siCabe = desde === 0 ? '' : ` data-desde="${desde}"`;
  const { tinta = 'tinta' } = impreso;
  const deSuLuz = luz > 0 && (tinta === 'tinta' || (tinta === 'acento' && luz > LUZ_CON_HUECO));
  const clases = [
    'i',
    // No `codigo` a secas, que es la clase de los programas del libro y les pone su tamaño de letra.
    impreso.letra === 'codigo' ? 'de-codigo' : '',
    tinta === 'acento' && deSuLuz ? '' : (impreso.tinta ?? ''),
    crece > 1 ? 'crece' : '',
  ]
    .filter(Boolean)
    .join(' ');
  const relleno = deSuLuz ? `fill:${colorDeLetraEnCss(luz)};` : '';
  // Con la letra tan grande como llega a verse. Así, a ninguna anchura pisa el borde.
  const hueco = huecoDe(letra, caras, BORDE / Math.max(1, Math.min(aLoAncho, aLoAlto)), crece);
  const justo = hueco < HUECO ? `;stroke-width:${Math.round(hueco * 100 * DECIMAS)}` : '';
  const hastaDonde = crece > 1 ? `;--entero:${Math.ceil(entero)}` : '';
  const estilo = ` style="${relleno}stroke:${colorDelHuecoEnCss(luz, tinta)}${justo}${hastaDonde}"`;
  return `<text class="${clases}"${siCabe}${estilo} transform="matrix(${m.join(' ')} ${decima(o[0])} ${decima(o[1])})" font-size="${decima(tamanoDeLetra(100))}" dy="${APOYO}" text-anchor="middle">${enTexto(impreso.texto)}</text>`;
}

/** Con qué anchuras de la estampa, en píxeles, se ve un letrero, y con cuáles más grande de lo que es. */
export interface Anchuras {
  /** Se ve desde esta. Con 0, desde cualquiera. */
  readonly desde: number;
  /** Desde esta se lee tal como es. Hasta llegar a ella se agranda lo que le falta. */
  readonly entero: number;
  /** Cuántas veces su tamaño se ve en la más estrecha, que es donde más se agranda. */
  readonly crece: number;
}

export interface OpcionesDeEstampa {
  readonly ancho: number;
  readonly alto: number;
  readonly titulo: string;
  /**
   * Con qué anchuras se ve un letrero, por lo que mide su letra, en puntos de la estampa, y por lo que puede crecer. Con
   * `null`, con ninguna, y no se imprime. Si falta, se imprimen todos.
   */
  readonly enQueAnchuras?: (alto: number, tope: number) => Anchuras | null;
  /** Lo que puede crecer cada letrero. Si falta, ninguno crece. */
  readonly topeDe?: (solido: Solido, impreso: Impreso) => number;
}

export function grabar(
  montaje: Montaje,
  { ancho, alto, titulo, enQueAnchuras, topeDe }: OpcionesDeEstampa,
): Estampa {
  const c = camaraDeEstampa(montaje.pose, ancho, alto);
  const puntosPorUnidad = (en: V3): number => {
    const [a, b] = [proyectar(c, en), proyectar(c, mas(en, c.delMontaje.ejes.derecha))];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  const cuerpos = sinLoTapado(sinMotas(montaje.solidos, puntosPorUnidad), puntosPorUnidad)
    .flatMap(cuerposDe)
    .flatMap((cuerpo) => porDelante(c, cuerpo) ?? []);
  const luz = haciaElMundo(c, LUZ);
  const porCapas = capas(c, cuerpos);
  const huellas = cuerpos.map(({ vertices }) => {
    const contorno = envolvente(vertices.map((p) => proyectar(c, p)));
    return { contorno, ocupa: Math.abs(area(contorno)) };
  });
  const laMayor = huellas.reduce((mayor, { ocupa }) => Math.max(mayor, ocupa), 0);
  const conSombra = cuerpos.filter(
    ({ solido, vertices }) =>
      solido.copias === undefined ||
      Math.abs(area(envolvente(vertices.map((p) => proyectar(c, p))))) > SIN_SOMBRA,
  );
  /** Lo que va en más de un trozo: un cuerpo que se ha partido, o los tramos de un hilo con arco y de un vaso. */
  const enTrozos = Map.groupBy(
    porCapas.flat().filter(({ partido, cuerpo }) => partido || cuerpo.tramo === true),
    ({ cuerpo }) => (cuerpo.tramo === true ? cuerpo.solido : cuerpo),
  );

  let trazos = 0;
  const grabarGrupo = (grupo: readonly Trozo[]): string => {
    const contornos: string[] = [];
    const fondos: string[] = [];
    const penumbras: string[] = [];
    const letras: string[] = [];
    const aristas = new Map<number, string[]>();
    /** Siluetas de lo repetido, con su línea: el papel y el contorno en un solo trazo. */
    const repetidos = new Map<number, string[]>();
    const planas = new Map<number, string[]>();
    const manojos: Manojos = new Map();
    const tenir = (d: string, cuanto: number): void => {
      const nivel = Math.round(cuanto * 100) / 100;
      if (nivel > 0 && d !== '') juntar(planas, nivel, d);
    };
    const pluma = (corto: number): number => Math.max(2, decima(aristaPara(corto)));
    const repasar = (d: string, corto: number): void => {
      juntar(aristas, pluma(corto), d);
    };
    for (const trozo of grupo) {
      const { cuerpo, caja } = trozo;
      const { solido, redondo } = cuerpo;
      const tinta = TINTAS[cuerpo.material];
      const ventanas = trozo.partido ? trozo.siluetas : null;
      const asoma = (poligono: readonly Punto[]): readonly (readonly Punto[])[] =>
        ventanas === null
          ? [poligono]
          : ventanas.map((ventana) => recortar(poligono, ventana)).filter((queda) => queda.length > 2);
      const visibles = cuerpo.caras.flatMap((cara) => {
        if (punto(cara.normal, mas(c.ojo, cara.origen, -1)) <= 0) return [];
        const entera = cara.esquinas.map((p) => proyectar(c, p));
        return [{ cara, entera, contornos: asoma(entera) }];
      });
      const siluetas =
        cuerpo.recorte === undefined ? trozo.siluetas : visibles.flatMap(({ contornos: suyos }) => suyos);
      const deUnTrazo =
        solido.copias !== undefined &&
        ventanas === null &&
        cuerpo.recorte === undefined &&
        redondo === undefined;
      if (deUnTrazo) {
        const suya = pluma(visibles.reduce((n, { entera }) => n + ladoCorto(entera) / visibles.length, 0));
        for (const silueta of siluetas) juntar(repetidos, suya, cerrado(silueta));
        for (const d of deDentro(visibles.map(({ entera }) => entera))) juntar(aristas, suya, d);
      } else fondos.push(...siluetas.map(cerrado));
      if (solido.copias === undefined) {
        const suyos = enTrozos.get(cuerpo.tramo === true ? solido : cuerpo);
        if (suyos === undefined) contornos.push(...siluetas.map(cerrado));
        else {
          const { alAire, enElCorte } = filosDe(c, trozo, suyos);
          contornos.push(...alAire);
          for (const d of enElCorte) repasar(d, Math.min(caja[2] - caja[0], caja[3] - caja[1]));
        }
      }
      const luzPropia = cuerpo.material === 'dato' ? 1 : cuerpo.luz;
      if (redondo !== undefined) {
        const { costado, lleno } = rayarRedondo(c, cuerpo, redondo, manojos, ventanas);
        const corto = Math.min(caja[2] - caja[0], caja[3] - caja[1]);
        if (ventanas === null) repasar(cerrado(costado), corto);
        for (const queda of asoma(lleno)) tenir(cerrado(queda), 0.9);
        if (redondo.esfera)
          for (const silueta of siluetas) tenir(cerrado(silueta), luzPropia * TINTE_DE_LA_LUZ);
      }
      const colmado = redondo !== undefined && redondo.lleno > 0.01;
      for (const { cara, entera, contornos: suyos } of visibles) {
        const corto = ladoCorto(entera);
        if (cara.bordes === undefined && ventanas === null) {
          if (!deUnTrazo) repasar(cerrado(entera), corto);
        } else {
          const lados =
            cara.bordes?.map((lado) => lado.map((p) => proyectar(c, p))) ??
            entera.map((p, i) => [p, entera[(i + 1) % entera.length] ?? p]);
          for (const lado of lados) for (const d of enVentanas(ventanas, lado)) repasar(d, corto);
        }
        for (const queda of suyos)
          tenir(cerrado(queda), redondo === undefined ? luzPropia * TINTE_DE_LA_LUZ : colmado ? 0.9 : 0);
        if (colmado) continue;
        // Las paredes de un vaso son redondas, aunque aquí vayan en trozos planos.
        const enAnillos = solido.forma === 'vaso' && cara.bordes !== undefined;
        const dePie = tinta.trazo === 'de-pie' && !enAnillos && Math.abs(cara.normal[1]) < 0.7;
        const orientada: Cara = dePie
          ? { ...cara, u: cara.v, v: cara.u, mideU: cara.mideV, mideV: cara.mideU }
          : cara;
        const sombras = sombrasEn(c, cara, cuerpo, conSombra, luz, suyos);
        penumbras.push(...sombras.map(cerrado));
        rayarCara(
          c,
          orientada,
          tonoFinal(tonoDeLuz(desdeElOjo(c, cara.normal)), tinta, solido.tono),
          manojos,
          suyos,
          sombras,
          enAnillos,
        );
      }
      const como = { caras: cuerpo.caras, ventanas, luz: luzPropia, solido, enQueAnchuras, topeDe };
      letras.push(...cuerpo.letras.map((letra) => letrero(c, letra, como)));
    }
    for (const d of [...aristas.values(), ...manojos.values()]) trazos += d.length;
    return [
      contornos.length > 0 ? `<path class="c" d="${contornos.join('')}"/>` : '',
      fondos.length > 0 ? `<path class="f" d="${fondos.join('')}"/>` : '',
      ...[...repetidos].map(([grosor, d]) => `<path class="f" d="${d.join('')}" stroke-width="${grosor}"/>`),
      ...[...planas].map(([nivel, d]) => `<path class="t" fill-opacity="${nivel}" d="${d.join('')}"/>`),
      ...[...manojos].map(([clave, d]) => {
        const [clase, t, s] = clave.split('|');
        return `<path class="${clase}" style="--t:${t};--s:${s}" d="${d.join('')}"/>`;
      }),
      penumbras.length > 0 ? `<path class="p" d="${penumbras.join('')}"/>` : '',
      ...[...aristas].map(([grosor, d]) => `<path class="a" stroke-width="${grosor}" d="${d.join('')}"/>`),
      ...letras,
    ].join('');
  };

  const partes = porCapas.flatMap((capa) =>
    [...Map.groupBy(capa, ({ cuerpo }) => cuerpo.pieza ?? '')].map(([pieza, grupo]) =>
      pieza === '' ? `<g>${grabarGrupo(grupo)}</g>` : `<g data-pieza="${pieza}">${grabarGrupo(grupo)}</g>`,
    ),
  );
  return {
    svg: `<svg class="estampa" stroke-width="${CONTORNO * DECIMAS}" viewBox="0 0 ${ancho * DECIMAS} ${alto * DECIMAS}" role="img" aria-label="${enTexto(titulo)}">${partes.join('')}</svg>`,
    ancho,
    alto,
    trazos,
    silueta: envolvente(porCapas.flat().flatMap(({ siluetas }) => siluetas.flat())),
    sombra: huellas
      .filter(({ ocupa }) => ocupa > laMayor * PEQUENO)
      .map(({ contorno }) => cerrado(contorno))
      .join(''),
  };
}
