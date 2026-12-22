/**
 * Qué tensión hay en cada punto de una red de interruptores y qué bit se lee en él.
 *
 * El modelo es el de interruptores con umbral. Un nMOS conduce si su puerta está al menos un umbral por
 * encima de lo que deja pasar, así que pasa un 0 entero y un 1 recortado; con el pMOS ocurre al revés. Los
 * contactos de un relé no recortan nada, y una resistencia pierde contra cualquier interruptor que conduzca.
 * Un punto al que no llega ni la alimentación ni tierra se queda
 * con la carga que tuviera. Un punto del que tiran las dos está en corto, y su tensión no se sabe.
 *
 * En cada paso, todos los interruptores miran las tensiones del paso anterior y todos los nodos que se
 * tocan llegan a la vez a su nuevo valor. Un paso es, por tanto, lo que tarda una puerta lógica, y el
 * modelo supone que todas tardan lo mismo.
 */
import { GND, VDD, type Interruptor, type Nodo, type Red } from './red.ts';

/**
 * En milivoltios. La alimentación y los dos límites de lectura son los del microcontrolador TM4C123; el
 * umbral es del modelo, una cifra redonda. Entre un umbral y otro conducen los dos transistores de un
 * inversor, y esa franja es más ancha que la que el fabricante deja sin prometer.
 */
export const TENSIONES = { vdd: 3300, umbral: 700, vil: 1300, vih: 2000 } as const;

export interface Lectura {
  /** Milivoltios, o `null` si no se sabe. */
  readonly mv: number | null;
  /** `al-aire`: nadie lo sujeta y conserva la carga que tenía. `en-corto`: tiran de él hacia los dos lados. */
  readonly estado: 'alimentado' | 'al-aire' | 'en-corto';
}
export type Lecturas = Readonly<Record<Nodo, Lectura>>;

/** Tensión de cada entrada, en milivoltios. Una entrada que falta está al aire. */
export type Entradas = Readonly<Record<string, number>>;

export type Averia = 'abierto' | 'cerrado';
/** Interruptores que ya no obedecen a su puerta, por su ruta. */
export type Averias = Readonly<Record<string, Averia>>;

export type EstadoDeInterruptor = 'conduce' | 'cortado' | 'no-se-sabe';

export type Bit = 0 | 1;

const AL_AIRE: Lectura = { mv: null, estado: 'al-aire' };
const EN_CORTO: Lectura = { mv: null, estado: 'en-corto' };
const EN_DUDA: Lectura = { mv: null, estado: 'alimentado' };

/** El bit que lee en ese punto la puerta siguiente, o `null` si lo que hay no se puede dar por ninguno. */
export function bitDe(lectura: Lectura | undefined): Bit | null {
  const mv = lectura?.mv ?? null;
  if (mv === null) return null;
  if (mv <= TENSIONES.vil) return 0;
  return mv >= TENSIONES.vih ? 1 : null;
}

export const tensionDe = (bit: Bit): number => (bit === 1 ? TENSIONES.vdd : 0);

/** Las lecturas de una red recién conectada: solo se sabe lo que valen la alimentación, tierra y las entradas. */
export function sinTension(red: Red, entradas: Entradas): Lecturas {
  const fijas = fuentesDe(red, entradas);
  return Object.fromEntries(
    red.nodos.map((nodo) => {
      const mv = fijas.get(nodo);
      return [nodo, mv === undefined ? AL_AIRE : { mv, estado: 'alimentado' }];
    }),
  );
}

function fuentesDe(red: Red, entradas: Entradas): ReadonlyMap<Nodo, number> {
  const fuentes = new Map<Nodo, number>([
    [VDD, TENSIONES.vdd],
    [GND, 0],
  ]);
  for (const entrada of red.entradas) {
    const mv = entradas[entrada];
    if (mv !== undefined) fuentes.set(red.nodoDe[entrada] ?? entrada, mv);
  }
  return fuentes;
}

/** Un interruptor visto como paso: qué tensión sale por un lado cuando por el otro entra otra. */
interface Paso {
  readonly alto: (mv: number) => number | null;
  readonly bajo: (mv: number) => number | null;
}

const ENTERO: Paso = { alto: (mv) => mv, bajo: (mv) => mv };

/** `null` si está cortado, `quiza` si no se sabe lo que hay en su puerta. */
function pasoDe(interruptor: Interruptor, lecturas: Lecturas, averias: Averias): Paso | 'quiza' | null {
  const averia = averias[interruptor.id];
  if (averia !== undefined) return averia === 'cerrado' ? ENTERO : null;
  const lectura = lecturas[interruptor.mando];
  const { vdd, umbral } = TENSIONES;
  switch (interruptor.clase) {
    case 'nmos': {
      const mv = lectura?.mv ?? null;
      if (mv === null) return 'quiza';
      const tope = mv - umbral;
      if (tope <= 0) return null;
      return { alto: (entra) => Math.min(entra, tope), bajo: (entra) => (entra < tope ? entra : null) };
    }
    case 'pmos': {
      const mv = lectura?.mv ?? null;
      if (mv === null) return 'quiza';
      const suelo = mv + umbral;
      if (suelo >= vdd) return null;
      return { alto: (entra) => (entra > suelo ? entra : null), bajo: (entra) => Math.max(entra, suelo) };
    }
    case 'trabajo':
    case 'reposo': {
      const bit = bitDe(lectura);
      if (bit === null) return 'quiza';
      return (bit === 1) === (interruptor.clase === 'trabajo') ? ENTERO : null;
    }
  }
}

/** Cómo está un interruptor con las tensiones que hay ahora. */
export function comoEsta(
  interruptor: Interruptor,
  lecturas: Lecturas,
  averias: Averias = {},
): EstadoDeInterruptor {
  const paso = pasoDe(interruptor, lecturas, averias);
  if (paso === null) return 'cortado';
  return paso === 'quiza' ? 'no-se-sabe' : 'conduce';
}

interface Conexion {
  readonly hacia: Nodo;
  readonly paso: Paso | 'quiza';
}

function conexionesDe(
  red: Red,
  lecturas: Lecturas,
  averias: Averias,
): ReadonlyMap<Nodo, readonly Conexion[]> {
  const conexiones = new Map<Nodo, Conexion[]>(red.nodos.map((nodo) => [nodo, []]));
  for (const interruptor of red.interruptores) {
    const paso = pasoDe(interruptor, lecturas, averias);
    if (paso === null) continue;
    conexiones.get(interruptor.arriba)?.push({ hacia: interruptor.abajo, paso });
    conexiones.get(interruptor.abajo)?.push({ hacia: interruptor.arriba, paso });
  }
  return conexiones;
}

/**
 * Hasta dónde llega una tensión saliendo de sus fuentes por los interruptores que conducen, y con cuánto.
 * Si a un nodo llegan varias, se queda la mejor: la más alta desde la alimentación, la más baja desde
 * tierra. Con `conDuda` se cruzan también los interruptores de los que no se sabe si conducen.
 */
function alcanzar(
  conexiones: ReadonlyMap<Nodo, readonly Conexion[]>,
  fuentes: ReadonlyMap<Nodo, number>,
  lado: 'alto' | 'bajo',
  conDuda: boolean,
): ReadonlyMap<Nodo, number> {
  const mitad = TENSIONES.vdd / 2;
  const mejor = (nueva: number, vieja: number): boolean => (lado === 'alto' ? nueva > vieja : nueva < vieja);
  const alcanzados = new Map<Nodo, number>();
  for (const [nodo, mv] of fuentes) if (mv >= mitad === (lado === 'alto')) alcanzados.set(nodo, mv);
  const pendientes = [...alcanzados.keys()];
  for (let nodo = pendientes.pop(); nodo !== undefined; nodo = pendientes.pop()) {
    const mv = alcanzados.get(nodo);
    if (mv === undefined) continue;
    for (const { hacia, paso } of conexiones.get(nodo) ?? []) {
      if (fuentes.has(hacia) || (paso === 'quiza' && !conDuda)) continue;
      const llega = paso === 'quiza' ? mv : paso[lado](mv);
      if (llega === null) continue;
      const previa = alcanzados.get(hacia);
      if (previa !== undefined && !mejor(llega, previa)) continue;
      alcanzados.set(hacia, llega);
      pendientes.push(hacia);
    }
  }
  return alcanzados;
}

/** Los nodos a los que no llega nadie, agrupados por los interruptores que los unen entre sí. */
function cargaDe(
  nodo: Nodo,
  conexiones: ReadonlyMap<Nodo, readonly Conexion[]>,
  lecturas: Lecturas,
): number | null {
  const juntos = new Set([nodo]);
  for (const actual of juntos) for (const { hacia } of conexiones.get(actual) ?? []) juntos.add(hacia);
  const cargas = new Set([...juntos].map((junto) => lecturas[junto]?.mv ?? null));
  const [unica, otra] = cargas;
  return otra === undefined ? (unica ?? null) : null;
}

/** Las mismas conexiones, más las que hacen las resistencias, que dejan pasar cualquier tensión. */
function conResistencias(
  red: Red,
  conexiones: ReadonlyMap<Nodo, readonly Conexion[]>,
): ReadonlyMap<Nodo, readonly Conexion[]> {
  if (red.resistencias.length === 0) return conexiones;
  const todas = new Map<Nodo, readonly Conexion[]>(conexiones);
  for (const { arriba, abajo } of red.resistencias) {
    todas.set(arriba, [...(todas.get(arriba) ?? []), { hacia: abajo, paso: ENTERO }]);
    todas.set(abajo, [...(todas.get(abajo) ?? []), { hacia: arriba, paso: ENTERO }]);
  }
  return todas;
}

interface Alcance {
  readonly alto: ReadonlyMap<Nodo, number>;
  readonly bajo: ReadonlyMap<Nodo, number>;
  readonly quizaAlto: ReadonlyMap<Nodo, number>;
  readonly quizaBajo: ReadonlyMap<Nodo, number>;
}

const alcanceDe = (
  conexiones: ReadonlyMap<Nodo, readonly Conexion[]>,
  fuentes: ReadonlyMap<Nodo, number>,
): Alcance => ({
  alto: alcanzar(conexiones, fuentes, 'alto', false),
  bajo: alcanzar(conexiones, fuentes, 'bajo', false),
  quizaAlto: alcanzar(conexiones, fuentes, 'alto', true),
  quizaBajo: alcanzar(conexiones, fuentes, 'bajo', true),
});

/**
 * Desde arriba solo se puede subir hasta `sube`, y desde abajo solo bajar hasta `baja`, que está más alto.
 * Entre las dos no tira nadie: el hilo se queda donde estuviera.
 */
const sinQuienTire = (sube: number, baja: number, antes: number | null): Lectura => ({
  mv: antes === null ? null : Math.min(baja, Math.max(sube, antes)),
  estado: 'al-aire',
});

/** Lo que hay en un nodo según quién llega a él; `null` si no llega nadie, ni seguro ni quizá. */
function leer(
  nodo: Nodo,
  { alto, bajo, quizaAlto, quizaBajo }: Alcance,
  antes: number | null,
): Lectura | null {
  const desdeArriba = alto.get(nodo);
  const desdeAbajo = bajo.get(nodo);
  if (desdeArriba !== undefined && desdeAbajo !== undefined)
    return desdeArriba > desdeAbajo ? EN_CORTO : sinQuienTire(desdeArriba, desdeAbajo, antes);
  if (desdeArriba !== undefined)
    return quizaBajo.has(nodo) ? EN_DUDA : { mv: desdeArriba, estado: 'alimentado' };
  if (desdeAbajo !== undefined)
    return quizaAlto.has(nodo) ? EN_DUDA : { mv: desdeAbajo, estado: 'alimentado' };
  return quizaAlto.has(nodo) || quizaBajo.has(nodo) ? EN_DUDA : null;
}

/** Un paso: lo que hay en cada nodo después de que todos los interruptores miren lo que había. */
export function avanzar(red: Red, entradas: Entradas, lecturas: Lecturas, averias: Averias = {}): Lecturas {
  const fuentes = fuentesDe(red, entradas);
  const fuertes = conexionesDe(red, lecturas, averias);
  const todas = conResistencias(red, fuertes);
  const deInterruptores = alcanceDe(fuertes, fuentes);
  const deCualquiera = todas === fuertes ? deInterruptores : alcanceDe(todas, fuentes);
  return Object.fromEntries(
    red.nodos.map((nodo): [Nodo, Lectura] => {
      const fija = fuentes.get(nodo);
      if (fija !== undefined) return [nodo, { mv: fija, estado: 'alimentado' }];
      return [
        nodo,
        leer(nodo, deInterruptores, lecturas[nodo]?.mv ?? null) ??
          leer(nodo, deCualquiera, lecturas[nodo]?.mv ?? null) ?? {
            mv: cargaDe(nodo, todas, lecturas),
            estado: 'al-aire',
          },
      ];
    }),
  );
}

/**
 * ¿Hay ahora mismo un camino de la alimentación a tierra? Entonces pasa corriente sin parar, aunque nada
 * cambie. Cuentan las resistencias y los interruptores que conducen, y solo si por algún punto llega más
 * tensión desde arriba que desde abajo: sin esa diferencia no se mueve carga.
 */
export function gastaEnReposo(red: Red, lecturas: Lecturas, averias: Averias = {}): boolean {
  const conexiones = conResistencias(red, conexionesDe(red, lecturas, averias));
  const fuentes = fuentesDe(red, {});
  const alto = alcanzar(conexiones, fuentes, 'alto', false);
  const bajo = alcanzar(conexiones, fuentes, 'bajo', false);
  return red.nodos.some((nodo) => (alto.get(nodo) ?? -1) > (bajo.get(nodo) ?? TENSIONES.vdd));
}

export const mismaLectura = (una: Lectura | undefined, otra: Lectura | undefined): boolean =>
  una?.mv === otra?.mv && una?.estado === otra?.estado;

/** ¿Hay lo mismo en todos los nodos? */
export function mismasLecturas(red: Red, unas: Lecturas, otras: Lecturas): boolean {
  return red.nodos.every((nodo) => mismaLectura(unas[nodo], otras[nodo]));
}

export interface Asentado {
  readonly lecturas: Lecturas;
  /** Pasos en los que algo cambió. */
  readonly pasos: number;
  /** Falso si al llegar al máximo todavía había algo moviéndose. */
  readonly estable: boolean;
}

/** Pone las entradas y deja pasar el tiempo hasta que nada cambie, o hasta `maximo` pasos. */
export function asentar(
  red: Red,
  entradas: Entradas,
  desde: Lecturas,
  maximo: number,
  averias: Averias = {},
): Asentado {
  const fijas = fuentesDe(red, entradas);
  let lecturas: Lecturas = {
    ...desde,
    ...Object.fromEntries([...fijas].map(([nodo, mv]) => [nodo, { mv, estado: 'alimentado' as const }])),
  };
  for (let pasos = 0; pasos < maximo; pasos += 1) {
    const siguientes = avanzar(red, entradas, lecturas, averias);
    if (mismasLecturas(red, lecturas, siguientes)) return { lecturas, pasos, estable: true };
    lecturas = siguientes;
  }
  return { lecturas, pasos: maximo, estable: false };
}
