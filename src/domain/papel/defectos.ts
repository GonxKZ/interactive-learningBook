/**
 * Qué tiene mal escrito una hoja de papel, y dónde.
 *
 * `doblar` hace lo que se le pide aunque no se pueda hacer con un papel: estira un paño, mete uno dentro de otro o
 * cierra una ventana, y devuelve una malla como si nada. Esto mira el resultado y lo compara con el recorte. Es para
 * las pruebas de quien escribe una hoja, y no para dibujar: con muchos pliegues tarda.
 */
import { cruz, largo as longitud, limitar, punto, resta } from '../montaje/algebra.ts';
import { anchoDeLetra } from '../montaje/camara.ts';
import type { Hoja, V3 } from '../montaje/montaje.ts';
import { ANCHO_DE_DOBLEZ, areaPlana, doblar, triangular } from './doblar.ts';
import type { Pano, Plano } from './doblar.ts';

export interface DefectoDeHoja {
  readonly que:
    /** El papel crece o encoge: el orden de los pliegues, o dos franjas que se pisan. `cuanto`, veces. */
    | 'el papel se estira'
    /** Dos paños ocupan el mismo sitio. `cuanto`, lo que se meten uno en otro, en grosores. */
    | 'el papel se atraviesa'
    /** Según cómo caiga, puede quedar tapada. `cuanto`, cero. */
    | 'una ventana toca a otra o al borde'
    /** El contorno se cruza consigo mismo, o hay una ventana fuera o dentro de otra. `cuanto`, papel que sobra. */
    | 'el papel no cubre el recorte'
    /** `de` y `a` son el mismo punto. */
    | 'un pliegue no tiene dirección'
    /** `cuanto`, los grados que se piden. */
    | 'un pliegue pasa de media vuelta'
    /** `cuanto`, lo que se sale del paño de su centro. */
    | 'una letra cruza un pliegue';
  /** En el plano de la hoja. */
  readonly en: Plano;
  readonly cuanto: number;
}

/** Un lado que crece o encoge menos que esto no se ve, y a un sobre de cuatro esquinas le pasa. */
const ESTIRON = 0.05;
/** En grosores. Menos que esto son redondeos. */
const ROCE = 0.05;

const medio = (a: Plano, b: Plano): Plano => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

function centroDe(puntos: readonly Plano[]): Plano {
  let [x, z] = [0, 0];
  for (const p of puntos) {
    x += p[0] / puntos.length;
    z += p[1] / puntos.length;
  }
  return [x, z];
}

/** Lo que un lado mide después de doblar, partido por lo que medía en el plano. A medio grosor. */
function estirones(haz: readonly Pano[], enves: readonly Pano[], grosor: number): DefectoDeHoja[] {
  return haz.flatMap(({ plano, esquinas }, k) => {
    const abajo = enves[k]?.esquinas ?? esquinas;
    const enMedio = esquinas.map((p, n): V3 => {
      const q = abajo[n] ?? p;
      return [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    });
    return plano.flatMap((a, i) => {
      const j = (i + 1) % plano.length;
      const [b = a, p = [0, 0, 0], q = p] = [plano[j], enMedio[i], enMedio[j]];
      const antes = Math.hypot(b[0] - a[0], b[1] - a[1]);
      // Un lado de menos de una décima de grosor mide lo que digan los redondeos.
      if (antes < grosor / 10) return [];
      const cuanto = longitud(resta(q, p)) / antes;
      return Math.abs(cuanto - 1) <= ESTIRON
        ? []
        : [{ que: 'el papel se estira', en: medio(a, b), cuanto } as const];
    });
  });
}

/** Casi todos los pares están lejos, y con estos tres basta para saberlo. */
const EJES: readonly V3[] = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
];

/** Un paño con su grosor: las esquinas de sus dos caras y las direcciones en las que puede separarse de otro. */
interface Losa {
  readonly plano: readonly Plano[];
  readonly puntas: readonly V3[];
  readonly aristas: readonly V3[];
  readonly caras: readonly V3[];
}

/** Los cantos de un paño se abren o se cierran a inglete en cada quiebro: no son perpendiculares a su cara. */
function losaDe(arriba: Pano, abajo: Pano): Losa {
  const siguiente = (i: number): number => (i + 1) % arriba.esquinas.length;
  const lados = arriba.esquinas.map((p, i) => resta(arriba.esquinas[siguiente(i)] ?? p, p));
  const cantos = arriba.esquinas.map((p, i) => resta(p, abajo.esquinas[i] ?? p));
  return {
    plano: arriba.plano,
    puntas: [...arriba.esquinas, ...abajo.esquinas],
    aristas: [...lados, ...cantos],
    caras: [arriba.normal, ...lados.map((lado, i) => cruz(lado, cantos[i] ?? arriba.normal))],
  };
}

/** Lo menos que se pisan dos losas vistas desde alguna de esas direcciones. Cero si alguna las separa. */
function loQueSePisan(una: Losa, otra: Losa, ejes: readonly V3[]): number {
  let menor = Infinity;
  for (const eje of ejes) {
    const largo = longitud(eje);
    if (largo < 1e-9) continue;
    let [a0, a1, b0, b1] = [Infinity, -Infinity, Infinity, -Infinity];
    for (const p of una.puntas) {
      const x = punto(p, eje);
      a0 = Math.min(a0, x);
      a1 = Math.max(a1, x);
    }
    for (const p of otra.puntas) {
      const x = punto(p, eje);
      b0 = Math.min(b0, x);
      b1 = Math.max(b1, x);
    }
    menor = Math.min(menor, (a1 - b0) / largo, (b1 - a0) / largo);
    if (menor <= 0) return 0;
  }
  return menor;
}

/** Cuánto se mete una losa en otra: lo menos que habría que moverla para separarlas. Cero si no se tocan. */
function loQueSeMete(una: Losa, otra: Losa): number {
  const deCara = loQueSePisan(una, otra, [...EJES, ...una.caras, ...otra.caras]);
  if (deCara === 0) return 0;
  const cruces = una.aristas.flatMap((a) => otra.aristas.map((b) => cruz(a, b)));
  return Math.min(deCara, loQueSePisan(una, otra, cruces));
}

/** Si dos paños se tocan ya en el plano. En la costura entre dos triángulos, el inglete los cruza una pizca. */
function sonVecinos(uno: readonly Plano[], otro: readonly Plano[]): boolean {
  const separados = [uno, otro].some((lazo) =>
    lazo.some((a, i) => {
      const b = lazo[(i + 1) % lazo.length] ?? a;
      const [deUno, deOtro] = [uno, otro].map((puntos) =>
        puntos.map(([x, z]) => (x - a[0]) * (b[1] - a[1]) - (z - a[1]) * (b[0] - a[0])),
      );
      if (deUno === undefined || deOtro === undefined) return false;
      return (
        Math.max(...deUno) < Math.min(...deOtro) - 1e-9 || Math.max(...deOtro) < Math.min(...deUno) - 1e-9
      );
    }),
  );
  return !separados;
}

function choques(haz: readonly Pano[], enves: readonly Pano[], grosor: number): DefectoDeHoja[] {
  const losas = haz.map((pano, k) => losaDe(pano, enves[k] ?? pano));
  return losas.flatMap((una, i) =>
    losas.slice(i + 1).flatMap((otra) => {
      const hondo = loQueSeMete(una, otra) / grosor;
      const cuanto = hondo > ROCE && sonVecinos(una.plano, otra.plano) ? 0 : hondo;
      return cuanto <= ROCE
        ? []
        : [{ que: 'el papel se atraviesa', en: centroDe(otra.plano), cuanto } as const];
    }),
  );
}

/** Lo que un punto se separa de un lado. */
function hasta([x, z]: Plano, a: Plano, b: Plano): number {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = limitar(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1));
  return Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
}

/** Dónde se tocan los bordes de dos recortes, si se tocan. */
function dondeSeTocan(uno: readonly Plano[], otro: readonly Plano[]): Plano | null {
  const lado = (a: Plano, b: Plano, p: Plano): number =>
    (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]);
  for (const [i, a] of uno.entries()) {
    const b = uno[(i + 1) % uno.length] ?? a;
    for (const [k, c] of otro.entries()) {
      const d = otro[(k + 1) % otro.length] ?? c;
      if (hasta(a, c, d) < 1e-9) return a;
      if (hasta(c, a, b) < 1e-9) return c;
      const [deC, deD] = [lado(a, b, c), lado(a, b, d)];
      if (deC * deD >= 0 || lado(c, d, a) * lado(c, d, b) >= 0) continue;
      const t = deC / (deC - deD);
      return [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t];
    }
  }
  return null;
}

function delRecorte({ contorno, huecos = [] }: Hoja): DefectoDeHoja[] {
  const tocan = huecos.flatMap((hueco, i) =>
    [contorno, ...huecos.slice(0, i)].flatMap((otro): DefectoDeHoja[] => {
      const en = dondeSeTocan(hueco, otro);
      return en === null ? [] : [{ que: 'una ventana toca a otra o al borde', en, cuanto: 0 }];
    }),
  );
  if (tocan.length > 0) return tocan;
  const suma = (poligonos: readonly (readonly Plano[])[]): number =>
    poligonos.reduce((total, poligono) => total + Math.abs(areaPlana(poligono)), 0);
  const cuanto = suma(triangular(contorno, huecos)) - (suma([contorno]) - suma(huecos));
  return Math.abs(cuanto) < 1e-6 * suma([contorno])
    ? []
    : [{ que: 'el papel no cubre el recorte', en: centroDe(contorno), cuanto }];
}

function deLosPliegues({ pliegues = [], impresos = [] }: Hoja, grosor: number): DefectoDeHoja[] {
  return pliegues.flatMap(({ de, a, grados, ancho = ANCHO_DE_DOBLEZ }): DefectoDeHoja[] => {
    const largo = Math.hypot(a[0] - de[0], a[1] - de[1]);
    if (largo === 0) return [{ que: 'un pliegue no tiene dirección', en: de, cuanto: 0 }];
    const defectos: DefectoDeHoja[] = [];
    if (Math.abs(grados) > 180)
      defectos.push({ que: 'un pliegue pasa de media vuelta', en: medio(de, a), cuanto: grados });
    if (grados === 0) return defectos;
    const lado = ([x, z]: Plano): number =>
      ((x - de[0]) * (a[1] - de[1]) - (z - de[1]) * (a[0] - de[0])) / largo;
    for (const { texto, en, cuerpo } of impresos) {
      const [w, h] = [anchoDeLetra(texto, cuerpo) / 2, cuerpo / 2];
      const lados = [-w, w].flatMap((x) => [-h, h].map((z) => lado([en[0] + x, en[1] + z])));
      const franja = (grosor * ancho) / 2;
      const cuanto = Math.min(Math.max(...lados) + franja, franja - Math.min(...lados));
      if (cuanto > 1e-9) defectos.push({ que: 'una letra cruza un pliegue', en, cuanto });
    }
    return defectos;
  });
}

/** De cada clase de defecto, el peor. Lo demás suele salir de ahí, y se vuelve a mirar al corregirlo. */
function elPeor(defectos: readonly DefectoDeHoja[], medida: (cuanto: number) => number): DefectoDeHoja[] {
  const [primero, ...resto] = defectos;
  if (primero === undefined) return [];
  return [resto.reduce((peor, otro) => (medida(otro.cuanto) > medida(peor.cuanto) ? otro : peor), primero)];
}

/**
 * Lo que no se puede hacer con un papel de verdad, o no se ha escrito bien. Una lista vacía es que la hoja sale como
 * está en el plano: sin estirarse, sin atravesarse y con sus ventanas abiertas.
 */
export function defectosDeHoja(hoja: Hoja, grosor: number): readonly DefectoDeHoja[] {
  const { haz, enves } = doblar(hoja, grosor);
  return [
    ...delRecorte(hoja),
    ...deLosPliegues(hoja, grosor),
    ...elPeor(estirones(haz, enves, grosor), (veces) => Math.abs(Math.log(Math.max(veces, 1e-9)))),
    ...elPeor(choques(haz, enves, grosor), (hondo) => hondo),
  ];
}
