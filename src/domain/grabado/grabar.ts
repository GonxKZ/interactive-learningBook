/**
 * La estampa: un montaje en reposo, grabado en SVG al construir la página.
 *
 * Es lo que se ve antes de que llegue nada más, lo que se imprime y lo que queda sin JavaScript. Pinta de atrás
 * hacia delante: cada cuerpo tapa con papel lo que tiene detrás y encima lleva su contorno, su rayado y sus
 * aristas. Los cuerpos que no se tapan entre sí van juntos en la misma capa, y así una plancha de mil piezas
 * cabe en unas docenas de trazos.
 */
import { LUZ } from '../montaje/camara.ts';
import type { Impreso, Montaje, V3 } from '../montaje/montaje.ts';
import type { Cara, Cuerpo } from './cuerpos.ts';
import { cuerposDe } from './cuerpos.ts';
import type { Camara, Punto } from './geometria.ts';
import {
  area,
  camaraDeEstampa,
  cruz,
  dentroDe,
  estaDentro,
  desdeElOjo,
  envolvente,
  girar,
  haciaElMundo,
  mas,
  proyectar,
  punto,
  recortar,
  unidad,
} from './geometria.ts';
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
import { sinLoTapado } from './visibles.ts';

export interface Estampa {
  readonly svg: string;
  readonly ancho: number;
  readonly alto: number;
  /** Líneas que lleva. */
  readonly trazos: number;
  /** Contorno de todo lo dibujado, en puntos, para que el texto lo rodee. */
  readonly silueta: readonly Punto[];
}

interface Vista {
  readonly cuerpo: Cuerpo;
  readonly silueta: readonly Punto[];
  readonly caja: readonly [number, number, number, number];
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

function apuntar(manojos: Manojos, tono: number, separacion: number, d: string, sombra = false): void {
  juntar(
    manojos,
    `${sombra ? 'r s' : 'r'}|${Math.round(tono * 25) / 25}|${Math.round(separacion * 4) / 4}`,
    d,
  );
}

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
  sombras: readonly (readonly Punto[])[],
): void {
  const contorno = cara.esquinas.map((p) => proyectar(c, p));
  if (Math.abs(area(contorno)) < 6) return;
  const deLado = Math.abs(cara.normal[1]) < 0.7;
  const centro = mas(mas(cara.origen, cara.u, cara.mideU / 2), cara.v, cara.mideV / 2);
  const serie = (
    u: V3,
    v: V3,
    ancho: number,
    hondo: number,
    t: number,
    zonas: readonly (readonly Punto[])[] | null,
  ): void => {
    if (t < 0.015 || hondo <= 0) return;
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
      if (s * (t + pie) < 0.1) continue;
      const [a, b] = [en(-ancho / 2, reparto), en(ancho / 2, reparto)];
      const tramos = (zonas ?? [contorno]).flatMap((zona) => dentroDe(zona, a, b));
      const m = (k: number): Punto => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      for (const [entra, sale] of unir(tramos))
        apuntar(manojos, t + pie, s, linea(m(entra), m(sale)), zonas !== null);
    }
  };
  serie(cara.u, cara.v, cara.mideU, cara.mideV, Math.min(TONO_MAXIMO, tono), null);
  const cruce = tono - TONO_DE_CRUCE;
  if (cruce > 0.02) serie(cara.v, cara.u, cara.mideV, cara.mideU, cruce * 0.9, null);
  if (sombras.length === 0) return;
  serie(cara.u, cara.v, cara.mideU, cara.mideV, Math.min(TONO_MAXIMO, tono + 0.27), sombras);
  serie(cara.v, cara.u, cara.mideV, cara.mideU, 0.12 + Math.max(0, tono - 0.15) * 0.9, sombras);
}

const PARTES = 10;

/** Lo redondo se raya con anillos, y cada anillo engorda hacia la sombra. */
function rayarCilindro(
  c: Camara,
  cuerpo: Cuerpo,
  manojos: Manojos,
): { readonly costado: readonly Punto[]; readonly lleno: readonly Punto[] } {
  const { cilindro } = cuerpo;
  if (cilindro === undefined) return { costado: [], lleno: [] };
  const { base, eje, radio, alto, lleno } = cilindro;
  const lado = unidad(cruz(eje, mas(c.ojo, base, -1)));
  const frente = cruz(lado, eje);
  const en = (k: number, h: number): V3 => {
    const angulo = (k / PARTES) * Math.PI;
    return mas(mas(mas(base, eje, h), lado, Math.cos(angulo) * radio), frente, Math.sin(angulo) * radio);
  };
  const anillo = (h: number): readonly Punto[] =>
    Array.from({ length: PARTES + 1 }, (_, k) => proyectar(c, en(k, h)));
  const [abajo, arriba] = [proyectar(c, en(PARTES / 2, 0)), proyectar(c, en(PARTES / 2, alto))];
  const puntos = Math.hypot(arriba[0] - abajo[0], arriba[1] - abajo[1]) / alto;
  if (puntos * alto > 3) {
    const tinta = TINTAS[cuerpo.material];
    const { paso, nuevas, separacion } = lineasPara(puntos);
    const lineas = Math.min(400, Math.floor((alto / paso) * 2));
    for (let i = 1; i < lineas; i += 1) {
      const vuelta = anillo((i / 2) * paso);
      const s = (separacion / (1 + nuevas)) * (i % 2 === 1 ? nuevas : 1);
      for (let k = 0; k < PARTES; k += 2) {
        const [a, m, b] = [vuelta[k], vuelta[k + 1], vuelta[k + 2]];
        if (a === undefined || m === undefined || b === undefined) continue;
        const luz = tonoDeLuz(desdeElOjo(c, unidad(mas(en(k + 1, 0), base, -1))));
        apuntar(manojos, Math.min(TONO_MAXIMO, tonoFinal(luz, tinta)), s, linea(a, m, b));
      }
    }
  }
  return {
    costado: [...anillo(0), ...anillo(alto).toReversed()],
    lleno: lleno > 0.01 ? [...anillo(0), ...anillo(alto * lleno).toReversed()] : [],
  };
}

/**
 * Cuál de los dos va delante, o `null` si da igual.
 *
 * Si el plano de una cara los separa, el que está del lado de quien mira no puede quedar tapado por el otro. Cuando
 * un plano dice eso de uno y otro plano lo dice del otro, es que en la estampa no se pisan.
 */
function delante(c: Camara, a: Vista, b: Vista): Vista | null {
  const libres = new Set<Vista>();
  for (const [uno, otro] of [
    [a, b],
    [b, a],
  ] as const) {
    for (const cara of uno.cuerpo.caras) {
      const d = punto(cara.normal, cara.origen);
      const holgura = 1e-4 * (1 + Math.abs(d));
      if (!otro.cuerpo.vertices.every((v) => punto(cara.normal, v) >= d - holgura)) continue;
      // Lo que tiene entrantes puede asomar por los dos lados del plano de una de sus caras: entonces no los separa.
      if (uno.cuerpo.hueca && !uno.cuerpo.vertices.every((v) => punto(cara.normal, v) <= d + holgura))
        continue;
      libres.add(punto(cara.normal, c.ojo) > d ? otro : uno);
      if (libres.size > 1) return null;
    }
  }
  const [libre] = libres;
  if (libre !== undefined) return libre;
  const cerca = ({ cuerpo }: Vista): number => Math.max(...cuerpo.vertices.map((p) => punto(p, c.fuera)));
  const [da, db] = [cerca(a), cerca(b)];
  if (da === db) return null;
  return da > db ? a : b;
}

const sePisan = (a: Vista, b: Vista): boolean =>
  a.caja[0] < b.caja[2] && b.caja[0] < a.caja[2] && a.caja[1] < b.caja[3] && b.caja[1] < a.caja[3];

/** Lo que tapa un cuerpo: su silueta o, si tiene entrantes, la mayor de las caras que se ven. */
function loQueTapa(c: Camara, { cuerpo, silueta }: Vista): readonly Punto[] {
  if (cuerpo.hueca === undefined) return silueta;
  return cuerpo.caras
    .filter((cara) => punto(cara.normal, mas(c.ojo, cara.origen, -1)) > 0)
    .map((cara) => cara.esquinas.map((p) => proyectar(c, p)))
    .reduce<readonly Punto[]>(
      (mayor, otra) => (Math.abs(area(otra)) > Math.abs(area(mayor)) ? otra : mayor),
      [],
    );
}

/**
 * Reparte los cuerpos en capas: cada uno va una por encima de la más alta de las que tapa. Los que quedan tapados del
 * todo por otro no se graban.
 */
function capas(c: Camara, todas: readonly Vista[]): readonly (readonly Vista[])[] {
  const detras = new Map<Vista, Vista[]>(todas.map((v) => [v, []]));
  const tapadas = new Set<Vista>();
  const tapa = new Map(todas.map((v) => [v, loQueTapa(c, v)]));
  todas.forEach((a, i) => {
    for (let j = i + 1; j < todas.length; j += 1) {
      const b = todas[j];
      if (b === undefined || !sePisan(a, b) || tapadas.has(a) || tapadas.has(b)) continue;
      const primero = delante(c, a, b);
      if (primero === null) continue;
      const otro = primero === a ? b : a;
      detras.get(primero)?.push(otro);
      if (
        primero.cuerpo.material !== 'vidrio' &&
        otro.silueta.every((p) => estaDentro(tapa.get(primero) ?? [], p))
      )
        tapadas.add(otro);
    }
  });
  const vistas = todas.filter((v) => !tapadas.has(v));
  const nivel = new Map<Vista, number>();
  const abiertas = new Set<Vista>();
  const calcular = (v: Vista): number => {
    const hallado = nivel.get(v);
    if (hallado !== undefined) return hallado;
    if (abiertas.has(v)) return 0;
    abiertas.add(v);
    const n = (detras.get(v) ?? []).reduce((alta, otra) => Math.max(alta, calcular(otra) + 1), 0);
    abiertas.delete(v);
    nivel.set(v, n);
    return n;
  };
  const salida: Vista[][] = [];
  for (const v of vistas) (salida[calcular(v)] ??= []).push(v);
  return salida.filter((capa) => capa.length > 0);
}

/** Las sombras que otros cuerpos echan sobre una cara que mira hacia arriba. */
function sombrasEn(
  c: Camara,
  cara: Cara,
  dueno: Cuerpo,
  cuerpos: readonly Cuerpo[],
  luz: V3,
): readonly (readonly Punto[])[] {
  if (cara.normal[1] < 0.95 || luz[1] <= 0.05) return [];
  const y = cara.origen[1];
  const contorno = cara.esquinas.map((p) => proyectar(c, p));
  if (Math.abs(area(contorno)) < 300) return [];
  return cuerpos.flatMap((otro) => {
    if (otro === dueno || otro.material === 'vidrio') return [];
    const alturas = otro.vertices.map((v) => v[1]);
    if (Math.min(...alturas) < y - 1e-3 || Math.max(...alturas) < y + 1e-3) return [];
    const caidos = otro.vertices.map((v) => proyectar(c, mas(v, luz, -(v[1] - y) / luz[1])));
    const zona = recortar(envolvente(caidos), contorno);
    return zona.length > 2 && Math.abs(area(zona)) > 2 ? [zona] : [];
  });
}

/** Letra impresa en una superficie, con la inclinación que toma ahí. */
function letrero(c: Camara, { solido }: Cuerpo, impreso: Impreso): string {
  const alto = solido.forma === 'hoja' ? (solido.grosor ?? 0) : 'mide' in solido ? solido.mide[1] : 0;
  const en = (x: number, z: number): V3 =>
    mas(solido.en, girar([impreso.en[0] + x, alto, impreso.en[1] + z], solido.giro));
  const e = impreso.cuerpo / 100;
  const [o, x, z] = [proyectar(c, en(0, 0)), proyectar(c, en(e, 0)), proyectar(c, en(0, e))];
  const m = [x[0] - o[0], x[1] - o[1], z[0] - o[0], z[1] - o[1]].map((n) => Math.round(n * 1e4) / 1e4);
  if (Math.hypot(m[0] ?? 0, m[1] ?? 0) * 100 < 3) return '';
  const texto = impreso.texto.replace(/[&<>]/gu, (s) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[s] ?? s);
  return `<text class="${impreso.tinta === undefined ? 'i' : `i ${impreso.tinta}`}" transform="matrix(${m.join(' ')} ${decima(o[0])} ${decima(o[1])})" font-size="${100 * DECIMAS}" dy="${34 * DECIMAS}" text-anchor="middle">${texto}</text>`;
}

export interface OpcionesDeEstampa {
  readonly ancho: number;
  readonly alto: number;
  readonly titulo: string;
}

export function grabar(montaje: Montaje, { ancho, alto, titulo }: OpcionesDeEstampa): Estampa {
  const c = camaraDeEstampa(montaje.pose, ancho, alto);
  const puntosPorUnidad = (en: V3): number => {
    const [a, b] = [proyectar(c, en), proyectar(c, mas(en, c.delMontaje.ejes.derecha))];
    return Math.hypot(b[0] - a[0], b[1] - a[1]);
  };
  const cuerpos = sinLoTapado(montaje.solidos, puntosPorUnidad).flatMap(cuerposDe);
  const luz = haciaElMundo(c, LUZ);
  const vistas = cuerpos.flatMap((cuerpo): Vista[] => {
    const silueta = envolvente(cuerpo.vertices.map((v) => proyectar(c, v)));
    const xs = silueta.map((p) => p[0]);
    const ys = silueta.map((p) => p[1]);
    return [{ cuerpo, silueta, caja: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }];
  });

  let trazos = 0;
  const grabarGrupo = (grupo: readonly Vista[]): string => {
    const contornos: string[] = [];
    const fondos: string[] = [];
    const penumbras: string[] = [];
    const letras: string[] = [];
    const aristas = new Map<number, string[]>();
    const planas = new Map<number, string[]>();
    const manojos: Manojos = new Map();
    const tenir = (d: string, cuanto: number): void => {
      const nivel = Math.round(cuanto * 10) / 10;
      if (nivel > 0 && d !== '') juntar(planas, nivel, d);
    };
    const repasar = (d: string, corto: number): void => {
      juntar(aristas, Math.max(2, decima(aristaPara(corto))), d);
    };
    for (const { cuerpo, silueta, caja } of grupo) {
      const { solido, cilindro } = cuerpo;
      const tinta = TINTAS[cuerpo.material];
      const visibles = cuerpo.caras.filter((cara) => punto(cara.normal, mas(c.ojo, cara.origen, -1)) > 0);
      const siluetas =
        cuerpo.hueca === undefined
          ? [silueta]
          : visibles.map((cara) => cara.esquinas.map((p) => proyectar(c, p)));
      if (solido.copias === undefined) contornos.push(...siluetas.map(cerrado));
      fondos.push(...siluetas.map(cerrado));
      if (cilindro !== undefined) {
        const { costado, lleno } = rayarCilindro(c, cuerpo, manojos);
        repasar(cerrado(costado), Math.min(caja[2] - caja[0], caja[3] - caja[1]));
        tenir(cerrado(lleno), 0.9);
      }
      const colmado = cilindro !== undefined && cilindro.lleno > 0.01;
      const luzPropia = cuerpo.material === 'dato' ? 1 : cuerpo.luz;
      for (const cara of visibles) {
        const contorno = cara.esquinas.map((p) => proyectar(c, p));
        const perimetro = contorno.reduce((n, p, i) => {
          const q = contorno[(i + 1) % contorno.length] ?? p;
          return n + Math.hypot(q[0] - p[0], q[1] - p[1]);
        }, 0);
        repasar(cerrado(contorno), (4 * Math.abs(area(contorno))) / (perimetro || 1));
        tenir(cerrado(contorno), cilindro === undefined ? luzPropia : colmado ? 0.9 : 0);
        if (colmado) continue;
        const dePie = tinta.trazo === 'de-pie' && Math.abs(cara.normal[1]) < 0.7;
        const orientada: Cara = dePie
          ? { ...cara, u: cara.v, v: cara.u, mideU: cara.mideV, mideV: cara.mideU }
          : cara;
        const sombras = sombrasEn(c, cara, cuerpo, cuerpos, luz);
        penumbras.push(...sombras.map(cerrado));
        rayarCara(
          c,
          orientada,
          tonoFinal(tonoDeLuz(desdeElOjo(c, cara.normal)), tinta, solido.tono),
          manojos,
          sombras,
        );
      }
      const impresos = [
        ...(solido.impresos ?? []),
        ...(solido.forma === 'hoja' ? (solido.hoja.impresos ?? []) : []),
      ];
      letras.push(...impresos.map((impreso) => letrero(c, cuerpo, impreso)));
    }
    for (const d of [...aristas.values(), ...manojos.values()]) trazos += d.length;
    return [
      contornos.length > 0 ? `<path class="c" d="${contornos.join('')}"/>` : '',
      `<path class="f" d="${fondos.join('')}"/>`,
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

  const partes = capas(c, vistas).flatMap((capa) =>
    [...Map.groupBy(capa, ({ cuerpo }) => cuerpo.pieza ?? '')].map(([pieza, grupo]) =>
      pieza === '' ? `<g>${grabarGrupo(grupo)}</g>` : `<g data-pieza="${pieza}">${grabarGrupo(grupo)}</g>`,
    ),
  );
  const nombre = titulo.replace(/"/gu, '&quot;');
  return {
    svg: `<svg class="estampa" stroke-width="${CONTORNO * DECIMAS}" viewBox="0 0 ${ancho * DECIMAS} ${alto * DECIMAS}" role="img" aria-label="${nombre}">${partes.join('')}</svg>`,
    ancho,
    alto,
    trazos,
    silueta: envolvente(vistas.flatMap(({ silueta }) => silueta)),
  };
}
