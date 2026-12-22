/**
 * Pasar una hoja: la curva que hace el papel cuando se coge por el borde y se lleva al otro lado del lomo.
 *
 * El papel se dobla, pero no se estira. Lo más general que puede hacer sin arrugarse es curvarse alrededor de rectas,
 * y si el lomo no se mueve, esas rectas salen todas de un mismo punto de la prolongación del lomo: la hoja es un
 * trozo de cono. Aquí se dobla un poco en cada recta, una detrás de otra, y sale una franja plana entre cada dos.
 * Si se coge por la esquina de abajo, el vértice del cono está por debajo y esa esquina va por delante.
 *
 * Las coordenadas son las de la página: x desde el lomo, y hacia abajo, z hacia quien lee.
 */

export type Plano = readonly [x: number, y: number];

export interface Franja {
  /** Qué parte de la página es, de 0 a 1. Solapa un pelo con la siguiente. */
  readonly recorte: readonly Plano[];
  /** Para `matrix3d`, por columnas y en píxeles, con el origen arriba en el lomo. No lleva perspectiva. */
  readonly matriz: readonly number[];
  /** De −1 a 1: cuánta luz recibe respecto a la página plana, en su borde del lomo y en el de fuera. */
  readonly luz: readonly [number, number];
  /** Para llevar la luz de un borde al otro con un degradado: su ángulo en CSS, y dónde cae cada borde, de 0 a 1. */
  readonly degradado: { readonly grados: number; readonly de: number; readonly a: number };
  /** La que ve el lector. */
  readonly cara: 'anverso' | 'reverso';
}

/** Una sombra sobre una de las dos páginas de debajo: un cuadrilátero de borde a borde, para pintar difuminado. */
export interface SombraDeHoja {
  readonly pagina: 'derecha' | 'izquierda';
  /** Distancias al lomo, de 0 a 1, en el borde de arriba y en el de abajo de la página. */
  readonly desde: readonly [arriba: number, abajo: number];
  readonly hasta: readonly [arriba: number, abajo: number];
  /** De 0 a 1. */
  readonly fuerza: number;
  /** Radio del difuminado, en anchos de página: más cuanto más alta está la hoja. */
  readonly difumina: number;
}

export interface HojaAlPasar {
  /** Como mucho, `n` curvas y dos planas. */
  readonly franjas: (n: number) => readonly Franja[];
  readonly sombra: readonly SombraDeHoja[];
}

export interface DeQueHoja {
  readonly ancho: number;
  readonly alto: number;
}

/** Distancia del ojo a la mesa, en altos de página. Va en el `perspective` de quien contiene las franjas. */
export const PERSPECTIVA = 2.6;
/** Cuánto va el borde por delante del lomo. */
const VENTAJA = 0.85;
/** Hacia la luz, como en `montaje/camara.ts`: desde arriba a la izquierda. */
const HACIA_LA_LUZ = { x: -0.62, z: 0.6 } as const;
/** Al coger la hoja por una esquina, a cuántos altos de página queda el vértice del cono. */
const VERTICE = 1.35;

type Matriz = readonly number[];
const IDENTIDAD: Matriz = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
/** La hoja al otro lado. Escrita a mano para que al llegar no baile ni una cifra. */
const VUELTA: Matriz = [-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, -1, 0, 0, 0, 0, 1];

const limitar = (x: number): number => Math.min(1, Math.max(0, x));
const suave = (t: number): number => t * t * (3 - 2 * t);
/** Al revés que `suave`: en qué momento se ha llegado a esa parte. */
const cuando = (parte: number): number => 0.5 - Math.sin(Math.asin(1 - 2 * limitar(parte)) / 3);

const limitarLuz = (x: number): number => Math.min(1, Math.max(-1, x));

const en = (m: Matriz, i: number): number => m[i] ?? 0;
function producto(a: Matriz, b: Matriz): Matriz {
  return Array.from({ length: 16 }, (_, i) => {
    const [fila, columna] = [i % 4, i - (i % 4)];
    return [0, 1, 2, 3].reduce((t, k) => t + en(a, fila + k * 4) * en(b, columna + k), 0);
  });
}
export const llevar = (m: Matriz, [x, y]: Plano): readonly [number, number, number] => [
  en(m, 0) * x + en(m, 4) * y + en(m, 12),
  en(m, 1) * x + en(m, 5) * y + en(m, 13),
  en(m, 2) * x + en(m, 6) * y + en(m, 14),
];

/** Giro de la página alrededor de una recta suya, que se levanta de la mesa por la derecha. */
function doblar([px, py]: Plano, [ex, ey]: Plano, angulo: number): Matriz {
  const [c, s] = [Math.cos(angulo), -Math.sin(angulo)];
  const k = 1 - c;
  const giro: Matriz = [
    ex * ex * k + c,
    ex * ey * k,
    -ey * s,
    0,
    ex * ey * k,
    ey * ey * k + c,
    ex * s,
    0,
    ey * s,
    -ex * s,
    c,
    0,
    0,
    0,
    0,
    1,
  ];
  const [x, y, z] = llevar(giro, [px, py]);
  return [...giro.slice(0, 12), px - x, py - y, -z, 1];
}

/** Lo que queda de un polígono a un lado de una recta. */
function cortar(poligono: readonly Plano[], lado: (p: Plano) => number): readonly Plano[] {
  return poligono.flatMap((p, i) => {
    const q = poligono[(i + 1) % poligono.length] ?? p;
    const [a, b] = [lado(p), lado(q)];
    const dentro = a >= 0 ? [p] : [];
    if (a >= 0 === b >= 0) return dentro;
    const t = a / (a - b);
    return [...dentro, [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t] as const];
  });
}

/** Un degradado perpendicular a la recta, con sus dos topes medidos como los mide CSS: a lo largo de su propia línea. */
function degradado(
  inclina: number,
  [de, a]: readonly [number, number],
  ancho: number,
  alto: number,
): Franja['degradado'] {
  const largo = Math.hypot(1, inclina);
  const [gx, gy] = [1 / largo, -inclina / largo];
  const linea = ancho * Math.abs(gx) + alto * Math.abs(gy);
  const tope = (x: number): number => ((x - ancho / 2) * gx) / linea + 0.5;
  return { grados: (Math.atan2(gx, -gy) * 180) / Math.PI, de: tope(de), a: tope(a) };
}

/**
 * Cómo está la hoja con el paso a medias.
 *
 * `avance` va de 0, en la página derecha, a 1, en la izquierda. `agarre` es por dónde se ha cogido: 0 arriba, 1 abajo.
 */
export function hojaAlPasar(avance: number, agarre: number, { ancho, alto }: DeQueHoja): HojaAlPasar {
  const paso = limitar(avance);
  const tuerce = (limitar(agarre) - 0.5) * 2;
  // El vértice del cono está a `1 / cerca` por debajo del borde de la página, o por encima si se coge de arriba.
  const cerca = Math.abs(tuerce) / (VERTICE * alto);
  const borde = tuerce >= 0 ? alto : 0;
  /** Cuánto ha girado la hoja en la recta que corta el borde a una distancia `u` del lomo. */
  const angulo = (u: number): number => Math.PI * suave(limitar(paso * (1 + VENTAJA) - VENTAJA * (1 - u)));
  /** Cuánto queda un punto por fuera de la recta que corta el borde a una distancia `u` del lomo. */
  const porFuera = ([x, y]: Plano, u: number): number => x - u * ancho * (1 + Math.abs(borde - y) * cerca);

  const franjas = (n: number): readonly Franja[] => {
    if (paso === 0 || paso === 1) {
      const cara = paso === 0 ? 'anverso' : 'reverso';
      const recorte = [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ] as const;
      return [
        {
          recorte,
          matriz: paso === 0 ? IDENTIDAD : VUELTA,
          luz: [0, 0],
          degradado: { grados: 90, de: 0, a: 1 },
          cara,
        },
      ];
    }
    // Donde el giro es constante la hoja está plana: con una franja basta. Lo demás se reparte por ángulo, y así
    // ningún quiebro es mayor que los otros.
    const [alLomo, alBorde] = [angulo(0) / Math.PI, angulo(1) / Math.PI];
    const curvas = Array.from({ length: n + 1 }, (_, i) =>
      limitar(1 - (paso * (1 + VENTAJA) - cuando(alLomo + ((alBorde - alLomo) * i) / n)) / VENTAJA),
    );
    const cortes = [...new Set([0, ...curvas, 1])];
    const salida: Franja[] = [];
    let matriz = IDENTIDAD;
    let girado = 0;
    cortes.slice(0, -1).forEach((desde, i) => {
      const hasta = cortes[i + 1] ?? 1;
      // La media de los giros de sus dos bordes: así el quiebro con la vecina es el reparto justo.
      const total = (angulo(desde) + angulo(hasta)) / 2;
      const q = desde * ancho;
      const inclina = -Math.sign(tuerce) * q * cerca;
      const largo = Math.hypot(inclina, 1);
      matriz = producto(matriz, doblar([q, borde], [inclina / largo, 1 / largo], total - girado));
      girado = total;
      const solape = hasta < 1 ? 0.7 / ancho : 1;
      const pagina = [
        [0, 0],
        [ancho, 0],
        [ancho, alto],
        [0, alto],
      ] as const;
      const trozo = cortar(
        cortar(pagina, (p) => porFuera(p, desde)),
        (p) => -porFuera(p, hasta + solape),
      );
      if (trozo.length < 3) return;
      const medio = trozo.reduce<Plano>(
        (t, p) => [t[0] + p[0] / trozo.length, t[1] + p[1] / trozo.length],
        [0, 0],
      );
      const [x, y, z] = llevar(matriz, medio);
      const normal = [en(matriz, 8), en(matriz, 9), en(matriz, 10)] as const;
      const haciaElOjo = -x * normal[0] + (alto / 2 - y) * normal[1] + (PERSPECTIVA * alto - z) * normal[2];
      const frente = haciaElOjo >= 0 ? 1 : -1;
      /** La que recibe la hoja donde ha girado `a`, sin contar lo que tuerce la recta. */
      const luzCon = (a: number): number =>
        limitarLuz(frente * (Math.cos(a) * HACIA_LA_LUZ.z - Math.sin(a) * HACIA_LA_LUZ.x) - HACIA_LA_LUZ.z);
      const enMedio = 1 + (alto / 2) * cerca;
      const cae = -Math.sign(tuerce) * ((desde + hasta) / 2) * ancho * cerca;
      salida.push({
        recorte: trozo.map(([px, py]) => [px / ancho, py / alto] as const),
        matriz,
        luz: [luzCon(angulo(desde)), luzCon(angulo(hasta))],
        degradado: degradado(cae, [desde * enMedio * ancho, hasta * enMedio * ancho], ancho, alto),
        cara: frente > 0 ? 'anverso' : 'reverso',
      });
    });
    return salida;
  };

  return {
    franjas,
    sombra: sombraDe(
      angulo,
      [Math.abs(borde), alto - borde].map((lejos) => 1 + lejos * cerca),
    ),
  };
}

/** Hasta dónde llega la sombra de uno de los dos bordes de la hoja, el de arriba o el de abajo. */
function caida(
  angulo: (u: number) => number,
  abre: number,
): Readonly<Record<'derecha' | 'izquierda' | 'alto' | 'borde', number>> {
  const pasos = 48;
  let [x, z] = [0, 0];
  let [derecha, izquierda, alto] = [0, 0, 0];
  for (let i = 0; i < pasos; i += 1) {
    const a = angulo((i + 0.5) / pasos / abre);
    x += Math.cos(a) / pasos;
    z += Math.sin(a) / pasos;
    alto = Math.max(alto, z);
    if (z < 1e-4) continue;
    derecha = Math.max(derecha, x - (z * HACIA_LA_LUZ.x) / HACIA_LA_LUZ.z);
    izquierda = Math.max(izquierda, -x);
  }
  return { derecha: limitar(derecha), izquierda: limitar(izquierda), alto, borde: z };
}

/** La sombra que deja sobre la mesa: larga y floja con la hoja en alto, corta y oscura al posarse. */
function sombraDe(angulo: (u: number) => number, aberturas: readonly number[]): readonly SombraDeHoja[] {
  const [arriba, abajo] = aberturas.map((abre) => caida(angulo, abre));
  if (arriba === undefined || abajo === undefined) return [];
  const alto = Math.max(arriba.alto, abajo.alto);
  if (alto < 1e-3) return [];
  const fuerza = Math.min(1, alto * 6) * (1 - 0.55 * alto);
  const difumina = 0.012 + 0.09 * alto;
  const salida: SombraDeHoja[] = [];
  if (arriba.derecha + abajo.derecha > 0) {
    salida.push({
      pagina: 'derecha',
      desde: [0, 0],
      hasta: [arriba.derecha, abajo.derecha],
      fuerza,
      difumina,
    });
  }
  // Hacia la luz no cae sombra: solo la penumbra del borde, que se cierra al posarse.
  if (arriba.izquierda + abajo.izquierda > 0) {
    const pegada = (lado: typeof arriba): number =>
      lado.izquierda === 0 ? 0 : limitar(lado.izquierda + 0.01 + 0.05 * lado.borde);
    salida.push({
      pagina: 'izquierda',
      desde: [0, 0],
      hasta: [pegada(arriba), pegada(abajo)],
      fuerza: fuerza * 0.7,
      difumina: 0.008 + 0.04 * Math.max(arriba.borde, abajo.borde),
    });
  }
  return salida;
}
