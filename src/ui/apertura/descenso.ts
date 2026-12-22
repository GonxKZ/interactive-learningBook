/**
 * La cámara que baja de una sala a un átomo sin un solo corte.
 *
 * Entre diez metros y diez nanómetros hay nueve órdenes de magnitud y un número de 32 bits, los que usa la
 * tarjeta gráfica, guarda siete cifras. La solución es no juntar nunca las dos cosas en la misma cuenta:
 *
 *  - Una mirada se escribe siempre en las unidades del nivel en el que está: «a 40 nm de este vaso», y no «a
 *    0,73281904… m de la puerta».
 *  - Pasar de un nivel al de al lado es una suma y un producto, en 64 bits, con números de tamaño parecido.
 *  - A la tarjeta solo le llega dónde cae cada nivel visto desde el ojo, medido en distancias de cámara. Lo que
 *    está cerca de lo que se mira da números cercanos a 1.
 */
import type { Montaje, V3 } from '#dominio/montaje/montaje.ts';

export interface Mirada {
  /** Cuántos niveles se ha bajado: 0 es el montaje de fuera. */
  readonly nivel: number;
  /** El punto al que se mira, en unidades de ese nivel. */
  readonly mira: V3;
  /** Lo lejos que está el ojo, en las mismas unidades. */
  readonly distancia: number;
  /** Grados alrededor de la vertical: con 0 se está delante. */
  readonly grados: number;
  /** De 0, a ras, a 90, desde arriba. */
  readonly altura: number;
}

/** Un nivel visto desde el de fuera: dónde cae su origen y cuántas veces más pequeña es su unidad. */
export interface Escalon {
  readonly metros: number;
  readonly en: V3;
  /**
   * Está puesto de pie: lo que dentro es hacia arriba, fuera es hacia quien mira. Un chip se describe tumbado y va
   * soldado en un módulo que está de canto, así que al caer contra él la pared pasa a ser el suelo.
   */
  readonly vuelca?: boolean;
}

/** Los tres ejes de la cámara, escritos en los ejes de un nivel. */
export interface Ejes {
  readonly derecha: V3;
  readonly arriba: V3;
  readonly adelante: V3;
}

/** Los niveles por los que se pasa al bajar. El primero no está dentro de nada. */
export function escalera(montaje: Montaje): readonly Escalon[] {
  const escalones: Escalon[] = [{ metros: montaje.metros, en: [0, 0, 0] }];
  for (let abajo = montaje.dentro; abajo !== undefined; abajo = abajo.montaje.dentro) {
    const [x = 0, y = 0, z = 0] = abajo.giro ?? [];
    if (y !== 0 || z !== 0 || (x !== 0 && x !== 90))
      throw new RangeError('La cámara solo sabe bajar a un nivel derecho o puesto de pie');
    escalones.push({ metros: abajo.montaje.metros, en: abajo.en, ...(x === 90 && { vuelca: true }) });
  }
  return escalones;
}

function escalon(escalera: readonly Escalon[], nivel: number): Escalon {
  const hallado = escalera[nivel];
  if (hallado === undefined) throw new RangeError(`No hay nivel ${nivel}: solo hay ${escalera.length}`);
  return hallado;
}

const por = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const resta = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const hacia = (a: V3, b: V3, k: number): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];

const alEntrar = ({ vuelca }: Escalon, [x, y, z]: V3): V3 => (vuelca === true ? [x, z, -y] : [x, y, z]);
const alSalir = ({ vuelca }: Escalon, [x, y, z]: V3): V3 => (vuelca === true ? [x, -z, y] : [x, y, z]);

/** Los ejes salen de los ángulos sin pasar por «arriba», y así se puede cruzar la vertical sin que nada se dé la vuelta. */
export function ejesDe({ grados, altura }: Mirada): Ejes {
  const a = (grados * Math.PI) / 180,
    h = (altura * Math.PI) / 180;
  const [sa, ca, sh, ch] = [Math.sin(a), Math.cos(a), Math.sin(h), Math.cos(h)];
  return { derecha: [ca, 0, -sa], arriba: [-sa * sh, ch, -ca * sh], adelante: [-sa * ch, -sh, -ca * ch] };
}

/** Cuántos vuelcos hay de la sala a un nivel. */
const vuelcos = (escalera: readonly Escalon[], nivel: number): number =>
  escalera.slice(0, nivel + 1).filter(({ vuelca }) => vuelca === true).length;

/** Los ejes de la cámara vistos desde otro nivel. */
export function ejesEn(escalera: readonly Escalon[], mirada: Mirada, nivel: number): Ejes {
  let { derecha, arriba, adelante } = ejesDe(mirada);
  for (let n = mirada.nivel; n > nivel; n -= 1) {
    const e = escalon(escalera, n);
    [derecha, arriba, adelante] = [alSalir(e, derecha), alSalir(e, arriba), alSalir(e, adelante)];
  }
  for (let n = mirada.nivel + 1; n <= nivel; n += 1) {
    const e = escalon(escalera, n);
    [derecha, arriba, adelante] = [alEntrar(e, derecha), alEntrar(e, arriba), alEntrar(e, adelante)];
  }
  return { derecha, arriba, adelante };
}

/** La misma mirada, escrita en las unidades de otro nivel. No se mueve nada. */
export function desdeNivel(escalera: readonly Escalon[], mirada: Mirada, nivel: number): Mirada {
  let { nivel: actual, mira, distancia } = mirada;
  while (actual > nivel) {
    const dentro = escalon(escalera, actual),
      fuera = escalon(escalera, actual - 1);
    const k = dentro.metros / fuera.metros;
    mira = hacia(dentro.en, alSalir(dentro, mira), k);
    distancia *= k;
    actual -= 1;
  }
  while (actual < nivel) {
    const fuera = escalon(escalera, actual),
      dentro = escalon(escalera, actual + 1);
    const k = fuera.metros / dentro.metros;
    mira = por(alEntrar(dentro, resta(mira, dentro.en)), k);
    distancia *= k;
    actual += 1;
  }
  // Con el objeto de frente, un vuelco es sumar 90 grados a la altura. De lado no se puede escribir con dos ángulos.
  const vuelta = 90 * (vuelcos(escalera, nivel) - vuelcos(escalera, mirada.nivel));
  return { ...mirada, nivel: actual, mira, distancia, altura: mirada.altura + vuelta };
}

/** Lo que recibe la tarjeta: el origen de un nivel visto desde el punto que se mira, y su unidad, en distancias de cámara. */
export interface Colocacion {
  readonly nivel: number;
  readonly origen: V3;
  readonly escala: number;
  readonly ejes: Ejes;
}

/**
 * Dónde cae cada nivel. Se salta los que son tan grandes que ya no se distinguen de un plano sin fin y los que
 * son tan pequeños que no llegan a un punto.
 */
export function colocar(
  escalera: readonly Escalon[],
  mirada: Mirada,
  { maximo = 1e4, minimo = 1e-6 }: { readonly maximo?: number; readonly minimo?: number } = {},
): readonly Colocacion[] {
  return escalera.flatMap((_, nivel) => {
    const { mira, distancia } = desdeNivel(escalera, mirada, nivel);
    const escala = 1 / distancia;
    if (escala > maximo || escala < minimo) return [];
    return [{ nivel, escala, origen: por(mira, -escala), ejes: ejesEn(escalera, mirada, nivel) }];
  });
}

/** Metros que hay de lado a lado del cuadro, a la altura de lo que se mira. */
export function anchoDelCuadro(
  escalera: readonly Escalon[],
  { nivel, distancia }: Mirada,
  campo: number,
  aspecto: number,
): number {
  return 2 * distancia * escalon(escalera, nivel).metros * Math.tan(campo / 2) * aspecto;
}

// --- Curvas -------------------------------------------------------------------------------------------------

export type Punto = readonly [t: number, v: number];

/**
 * Curva que pasa por unos puntos sin pasarse nunca de ellos: donde los datos se paran, se para, y donde suben, sube.
 * Con la velocidad continua, que es lo que el ojo nota.
 */
export function curva(puntos: readonly Punto[]): (t: number) => number {
  const n = puntos.length;
  const primero = puntos[0],
    ultimo = puntos[n - 1];
  if (primero === undefined || ultimo === undefined) throw new RangeError('Una curva necesita puntos');
  const pendientes = puntos.slice(1).map(([t, v], i) => {
    const [t0, v0] = puntos[i] ?? primero;
    if (!(t > t0)) throw new RangeError(`Los puntos de la curva no van en orden: ${t0}, ${t}`);
    return (v - v0) / (t - t0);
  });
  const tangentes = puntos.map((_, i) => {
    const a = pendientes[i - 1] ?? 0,
      b = pendientes[i] ?? 0;
    // En los extremos y donde cambia de sentido, quieta. Si no, la media armónica de las dos pendientes, que no llega
    // al doble de la menor. Hasta el triple, la curva no se sale de sus puntos.
    return i === 0 || i === n - 1 || a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  });
  return (t) => {
    if (t <= primero[0]) return primero[1];
    if (t >= ultimo[0]) return ultimo[1];
    let i = 0;
    while ((puntos[i + 1]?.[0] ?? Infinity) <= t) i += 1;
    const [t0, v0] = puntos[i] ?? primero,
      [t1, v1] = puntos[i + 1] ?? ultimo;
    const h = t1 - t0,
      s = (t - t0) / h;
    const m0 = (tangentes[i] ?? 0) * h,
      m1 = (tangentes[i + 1] ?? 0) * h;
    return v0 + s * (m0 + s * (3 * (v1 - v0) - 2 * m0 - m1 + s * (m0 + m1 - 2 * (v1 - v0))));
  };
}

// --- La película de una cámara ------------------------------------------------------------------------------

/** Un sitio por el que pasa la cámara. Con `para`, llega, se queda esos segundos y sale desde quieta. */
export interface Parada extends Mirada {
  readonly t: number;
  readonly para?: number;
}

/**
 * Une las paradas en una mirada por instante.
 *
 * La distancia va en logaritmo: bajar de un metro a un milímetro cuesta lo mismo que de un milímetro a una micra.
 * El punto que se mira se acerca al siguiente en proporción a la distancia que falta, y así lo que hay al fondo
 * no se mueve en la pantalla mientras se cae hacia ello. Al final se alisa un poco para que no se noten las
 * costuras entre un tramo y otro.
 */
export function filmar(
  escalera: readonly Escalon[],
  paradas: readonly Parada[],
  alisado = 0.22,
): (t: number) => Mirada {
  const primera = paradas[0];
  if (primera === undefined) throw new RangeError('La cámara no tiene adónde mirar');
  const puestas = paradas.flatMap((parada): readonly Parada[] =>
    parada.para === undefined ? [parada] : [parada, { ...parada, t: parada.t + parada.para }],
  );
  const metrosDe = (p: Mirada): number => p.distancia * escalon(escalera, p.nivel).metros;
  for (const [i, llega] of puestas.slice(1).entries()) {
    const sale = puestas[i] ?? primera;
    const deFuera = sale.nivel < llega.nivel ? sale : llega;
    if (vuelcos(escalera, sale.nivel) !== vuelcos(escalera, llega.nivel) && deFuera.grados !== 0)
      throw new RangeError(`En el segundo ${deFuera.t} cambia el suelo y la cámara no está de frente`);
  }
  const lejania = curva(puestas.map((p) => [p.t, Math.log(metrosDe(p))]));
  // Los ángulos se escriben en los ejes del nivel. Donde cambia el suelo, la cámara está de frente, y esa parada cuenta
  // en los dos lados. Si no lo estuviera, la imagen giraría de golpe: por eso se comprueba arriba.
  const suelos = new Map<number, readonly [grados: (t: number) => number, altura: (t: number) => number]>();
  const angulos = (nivel: number): readonly [(t: number) => number, (t: number) => number] => {
    const suelo = vuelcos(escalera, nivel);
    const hechas = suelos.get(suelo);
    if (hechas !== undefined) return hechas;
    const suyas = puestas.flatMap((p) => {
      const vuelta = suelo - vuelcos(escalera, p.nivel);
      return vuelta === 0 || p.grados === 0
        ? [{ t: p.t, grados: p.grados, altura: p.altura + 90 * vuelta }]
        : [];
    });
    const nuevas = [
      curva(suyas.map((p) => [p.t, p.grados])),
      curva(suyas.map((p) => [p.t, p.altura])),
    ] as const;
    suelos.set(suelo, nuevas);
    return nuevas;
  };

  const cruda = (t: number): Mirada => {
    let i = 0;
    while (i < puestas.length - 2 && (puestas[i + 1]?.t ?? Infinity) <= t) i += 1;
    const a = puestas[i] ?? primera,
      b = puestas[i + 1] ?? a;
    const metros = Math.exp(lejania(t));
    const da = metrosDe(a),
      db = metrosDe(b);
    // En el nivel más hondo de los dos, que es donde caben las cifras de ambos.
    const nivel = Math.max(a.nivel, b.nivel);
    const desde = desdeNivel(escalera, a, nivel).mira,
      hasta = desdeNivel(escalera, b, nivel).mira;
    const [grados, altura] = angulos(nivel);
    const lineal = b.t > a.t ? Math.min(1, Math.max(0, (t - a.t) / (b.t - a.t))) : 1;
    const suave = lineal * lineal * (3 - 2 * lineal);
    const cambia = Math.abs(Math.log(da / db));
    const porDistancia = cambia < 1e-9 ? suave : (da - metros) / (da - db);
    // Si apenas cambia de escala manda el tiempo; si cambia mucho, la distancia.
    const peso = Math.min(1, cambia / 0.7);
    const f = porDistancia * peso + suave * (1 - peso);
    // Desde el extremo que está más cerca, para no perder cifras.
    const mira: V3 =
      f > 0.5 ? hacia(hasta, resta(desde, hasta), 1 - f) : hacia(desde, resta(hasta, desde), f);
    return {
      nivel,
      mira,
      distancia: metros / escalon(escalera, nivel).metros,
      grados: grados(t),
      altura: altura(t),
    };
  };

  if (alisado <= 0) return cruda;
  return (t) => {
    const centro = cruda(t);
    let peso = 1;
    let mira: V3 = [0, 0, 0];
    for (const [d, w] of ALISADO) {
      for (const s of [-1, 1]) {
        const otra = desdeNivel(escalera, cruda(t + s * d * alisado), centro.nivel).mira;
        mira = hacia(mira, resta(otra, centro.mira), w);
        peso += w;
      }
    }
    return { ...centro, mira: hacia(centro.mira, mira, 1 / peso) };
  };
}

const ALISADO = [0.25, 0.5, 0.75, 1].map((d) => [d, Math.exp(-3 * d * d)] as const);
