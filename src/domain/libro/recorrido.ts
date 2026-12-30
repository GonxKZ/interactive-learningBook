/**
 * El recorrido por una lámina: en qué piezas se para, desde dónde se mira cada una y cómo se va de una a otra.
 *
 * El autor escribe una lista de paradas, que es el orden en que se cuenta. El lector las sigue o toca cualquier pieza
 * en cualquier momento, también a mitad de otro viaje. Por eso un viaje no va de una parada a la siguiente: va de lo
 * que se está viendo a donde se quiera ir. Todo es función del tiempo, y grabar un vídeo es pedir instantes.
 */
import type { PasoDeRecorrido } from '../anatomia/anatomia.ts';
import type { IdPieza } from '../compartido/identificadores.ts';
import { suma } from '../montaje/algebra.ts';
import type { Puestos } from '../montaje/contrato.ts';
import type { Montaje, Pose, V3 } from '../montaje/montaje.ts';
import { desdeDondeSeLee, LEGIBLE } from './legible.ts';
import type { Acercarse, Topes } from './legible.ts';
import { alLevantar, alPosar, DURACION_AL_LEVANTAR, DURACION_AL_POSAR } from './levantamiento.ts';
import type { Mandos } from './levantamiento.ts';

export interface Parada {
  readonly pieza: IdPieza;
  /** En qué montaje está: 0 el de fuera, 1 el que hay dentro, y así. De una parada a otra se baja uno como mucho. */
  readonly nivel: number;
  /** Cuánto está separado ese montaje al llegar, de 0 a 1. Si falta, como en la parada anterior. */
  readonly despiece?: number;
  /** Desde dónde se mira. Si falta, la pose del montaje. */
  readonly pose?: Pose;
  /** Desde dónde, en una página estrecha. Si falta, desde el mismo sitio. */
  readonly poseEstrecha?: Pose;
  /** Hasta dónde hay que acercarse, en cada página, si desde ahí no se lee lo que la pieza lleva escrito. */
  readonly acercarse?: Acercarse;
  readonly acercarseEnEstrecho?: Acercarse;
  /**
   * Si está, el lector puede cogerla con la mano. Dice qué otras piezas de su mismo ejemplar van detrás y cuánto:
   * 0 se quedan y 1 van con ella.
   */
  readonly suelta?: Readonly<Record<IdPieza, number>>;
  /** Punto de la pieza del que sale el hilo de su nombre. Si falta, no se rotula. */
  readonly ancla?: V3;
  /**
   * Si su nombre se escribe en la estampa: en todas, o solo en la que va a lo ancho del libro. El sitio lo busca
   * `llamadas.ts`.
   */
  readonly enLaEstampa?: 'siempre' | 'a-lo-ancho' | 'en-estrecho';
  /** Con `false` no sale en el hilo de paradas: se llega tocándola o desde otra pieza. */
  readonly enElHilo?: boolean;
  /** Si la parada enseña varias iguales a la vez: a cuál se acerca al volver a tocarla, y desde dónde se mira cada una. */
  readonly deUna?: DeUna;
  /** Si de varias iguales se va a una, porque con todas a la vista no se distinguen: cómo ir a las otras. */
  readonly iguales?: Iguales;
}

export interface Iguales {
  /** El sólido al que se va si no se ha tocado ninguno en concreto. */
  readonly una: string;
  /** Lo que hay de ella a cada una de las demás, por el nombre de su sólido. */
  readonly lejos: Readonly<Record<string, V3>>;
  /** En qué páginas se va a una. En la otra se ven todas. */
  readonly en: readonly ('ancho' | 'estrecho')[];
}

export interface DeUna {
  /** El ejemplar al que se va si no se ha tocado ninguno en concreto. */
  readonly primera: string;
  readonly mirada: (ejemplar: string) => Pick<Parada, 'pose' | 'poseEstrecha' | 'ancla'>;
}

/** Las mismas paradas, con una de ellas vista desde uno solo de sus ejemplares. */
export const deCerca = (paradas: readonly Parada[], cual: number, ejemplar: string): readonly Parada[] =>
  paradas.map((parada, i) => (i === cual ? { ...parada, ...parada.deUna?.mirada(ejemplar) } : parada));

/** Las mismas paradas, y en una de ellas, la que se ha tocado de sus iguales: la cámara se corre hasta ella. */
export const yendoA = (paradas: readonly Parada[], cual: number, solido: string): readonly Parada[] =>
  paradas.map((parada, i) => {
    const lejos = parada.iguales?.lejos[solido];
    if (i !== cual || lejos === undefined) return parada;
    const { pose, poseEstrecha, acercarse, acercarseEnEstrecho, ancla, iguales } = parada;
    const correr = (una: Pose): Pose => ({ ...una, mira: suma(una.mira, lejos) });
    const [aLoAncho, enEstrecho] = [iguales?.en.includes('ancho'), iguales?.en.includes('estrecho')];
    return {
      ...parada,
      ...(aLoAncho === true && pose !== undefined && { pose: correr(pose) }),
      ...(aLoAncho === true &&
        acercarse !== undefined && { acercarse: { ...acercarse, pose: correr(acercarse.pose) } }),
      ...(enEstrecho === true && poseEstrecha !== undefined && { poseEstrecha: correr(poseEstrecha) }),
      ...(enEstrecho === true &&
        acercarseEnEstrecho !== undefined && {
          acercarseEnEstrecho: { ...acercarseEnEstrecho, pose: correr(acercarseEnEstrecho.pose) },
        }),
      ...(ancla !== undefined && { ancla: suma(ancla, lejos) }),
    };
  });

/** Todo lo que se ve de una lámina en un instante. */
export interface Vista extends Mandos {
  /** En qué nivel se está; entre dos enteros, bajando de uno a otro. */
  readonly hondura: number;
  /** Un número y una cámara por nivel. */
  readonly despieces: readonly number[];
  readonly poses: readonly Pose[];
}

const suave = (t: number): number => t * t * (3 - 2 * t);
const mezcla = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Cuánto se aleja la cámara a mitad de un viaje. Con más, se sube más alto y se cruza la lámina más deprisa. */
const VUELO = 1.35;

/** Lo que se ve a lo ancho desde una cámara, en veces lo lejos que está: la mitad de lo que mide el papel. */
const SE_VE = 0.62;

/**
 * El camino más corto de una cámara a otra para el ojo: si lo que se busca no está a la vista, se aleja hasta que se
 * ven los dos sitios y se vuelve a acercar. Lo que cambia la imagen en cada instante es siempre lo mismo, y de vuelta
 * se pasa por donde se ha ido (van Wijk y Nuij, «Smooth and efficient zooming and panning», 2003).
 */
function vuelo(a: Pose, b: Pose) {
  const [w0, w1] = [a.distancia * SE_VE, b.distancia * SE_VE];
  const lejos = Math.hypot(b.mira[0] - a.mira[0], b.mira[1] - a.mira[1], b.mira[2] - a.mira[2]);
  const dos = VUELO * VUELO;
  if (lejos < 1e-3 * Math.min(w0, w1)) {
    // Sin moverse de sitio solo hay que acercarse, siempre al mismo ritmo.
    const zoom = Math.log(w1 / w0);
    return {
      largo: Math.abs(zoom) / VUELO,
      en: (t: number) => ({ cuanto: t, distancia: a.distancia * Math.exp(zoom * t) }),
    };
  }
  const r = (w: number, signo: 1 | -1): number => {
    const x = (w1 * w1 - w0 * w0 + signo * dos * dos * lejos * lejos) / (2 * w * dos * lejos);
    return -Math.asinh(x);
  };
  const [r0, r1] = [r(w0, 1), r(w1, -1)];
  return {
    largo: (r1 - r0) / VUELO,
    en: (t: number) => {
      const aqui = r0 + (r1 - r0) * t;
      const andado = (w0 / dos) * (Math.cosh(r0) * Math.tanh(aqui) - Math.sinh(r0));
      const ancho = (w0 * Math.cosh(r0)) / Math.cosh(aqui);
      return { cuanto: andado / lejos, distancia: ancho / SE_VE };
    },
  };
}

/** Lo largo que es el camino de una cámara a otra: 1 es, más o menos, pasar a lo que está justo al lado. */
export const loQueHayQueAndar = (a: Pose, b: Pose): number => vuelo(a, b).largo;

/** De una cámara a otra, por el camino que menos marea. */
export function entrePoses(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const { cuanto, distancia } = vuelo(a, b).en(t);
  return {
    mira: [
      mezcla(a.mira[0], b.mira[0], cuanto),
      mezcla(a.mira[1], b.mira[1], cuanto),
      mezcla(a.mira[2], b.mira[2], cuanto),
    ],
    distancia,
    grados: mezcla(a.grados, b.grados, t),
    altura: mezcla(a.altura, b.altura, t),
  };
}

/** Un camino por la lámina: dónde se para y cómo está todo en cada punto. */
export interface Trazado {
  readonly paradas: readonly Parada[];
  /**
   * El montaje en un punto del camino: 2 es la tercera parada y 2,5, a mitad de la siguiente. Donde nada cambia
   * devuelve los mismos sólidos.
   */
  readonly montajeEn: (avance: number) => Montaje;
  /** Si pasa de golpe de un estado al siguiente. Entonces lo que cambia lo llevan los resortes del motor. */
  readonly aSaltos?: boolean;
}

/** Una lámina: el orden en que se cuentan sus piezas y los casos que se pueden ver ocurrir en ella. */
export interface Guion extends Trazado {
  /** Desde dónde está grabada la estampa, a lo ancho del libro y en una página estrecha. */
  readonly reposo: { readonly ancho: Pose; readonly estrecho: Pose };
  /** Cómo está en el papel, si no es como en la primera parada. Así se despega y así vuelve. */
  readonly enElPapel?: Montaje;
  /** Por el nombre de su recorrido, con una parada para cada uno de sus pasos. */
  readonly casos: Readonly<Record<string, Trazado>>;
  /** De los casos en los que quien lee puede cambiar los números, quien los cuenta con otros. */
  readonly contar?: Readonly<Record<string, (con: Puestos) => ConOtrosNumeros>>;
  /** Lo que puede crecer cada letrero que se queda corto. Si falta, ninguno crece. */
  readonly topes?: Topes;
}

/** Un caso contado con los números que ha puesto quien lee. */
export interface ConOtrosNumeros extends Trazado {
  readonly titulo: string;
  readonly pasos: readonly PasoDeRecorrido[];
}

/** El mismo montaje visto desde otras cámaras, una por nivel. Los sólidos son los mismos objetos. */
export function conPoses(montaje: Montaje, poses: readonly (Pose | undefined)[], nivel = 0): Montaje {
  const { dentro } = montaje;
  return {
    ...montaje,
    pose: poses[nivel] ?? montaje.pose,
    ...(dentro === undefined
      ? {}
      : { dentro: { ...dentro, montaje: conPoses(dentro.montaje, poses, nivel + 1) } }),
  };
}

/**
 * Las mismas paradas, desde donde se leen en la página que haya. `punto` son los píxeles que mide en ella un punto de su
 * estampa.
 */
export const aSuTamano = (
  paradas: readonly Parada[],
  tamano: 'ancho' | 'estrecho',
  punto: number,
): readonly Parada[] =>
  paradas.map((parada) => {
    const abierta = (tamano === 'estrecho' ? parada.poseEstrecha : undefined) ?? parada.pose;
    if (abierta === undefined) return parada;
    const acercarse = tamano === 'estrecho' ? parada.acercarseEnEstrecho : parada.acercarse;
    const pose = desdeDondeSeLee(abierta, acercarse, LEGIBLE / punto);
    return pose === parada.pose ? parada : { ...parada, pose };
  });

/** La lámina en reposo: tinta en la página. */
export const impresa = (poses: readonly Pose[]): Vista => ({
  levanta: 0,
  materia: 0,
  hondura: 0,
  despieces: poses.map(() => 0),
  poses,
});

/** Cómo está todo al llegar a una parada, contando lo que han dejado hecho las anteriores. */
export function vistaDe(puesto: number, paradas: readonly Parada[], poses: readonly Pose[]): Vista {
  const despieces = poses.map(() => 0);
  const miradas = [...poses];
  for (const { nivel, despiece, pose } of paradas.slice(0, puesto + 1)) {
    if (despiece !== undefined) despieces[nivel] = despiece;
    const suya = pose ?? poses[nivel];
    if (suya !== undefined) miradas[nivel] = suya;
  }
  return { levanta: 1, materia: 1, hondura: paradas[puesto]?.nivel ?? 0, despieces, poses: miradas };
}

export interface Viaje {
  readonly duracion: number;
  /** Cuánto del camino se lleva recorrido, de 0 a 1. */
  readonly parte: (ms: number) => number;
  readonly en: (ms: number) => Vista;
}

const POR_PIEZA = 900;
/** Bajar o subir un nivel son dos o tres órdenes de magnitud: necesita más tiempo para que se entienda. */
const POR_NIVEL = 1250;
const COMO_MUCHO = 3300;
/** Lo que se añade por cada tramo de camino a partir de `AL_LADO`, medido en `loQueHayQueAndar`. */
const POR_LEJOS = 260;
const AL_LADO = 2;
/** Al salir del papel se empieza a viajar cuando ya se ha despegado. */
const DESPEGUE = 260;

/**
 * Las cámaras a mitad de viaje. Al bajar, la de fuera se queda quieta: el viaje lo hace la hondura, que va en línea
 * recta a lo que hay dentro. Un nivel que aún no se ve toma ya la cámara con la que se va a llegar.
 */
function camaras(a: Vista, b: Vista, s: number): readonly Pose[] {
  const [alto, bajo] = [Math.floor(a.hondura), Math.ceil(a.hondura)];
  return a.poses.map((pose, k) => {
    const suya = b.poses[k] ?? pose;
    const enUso = k === alto || k === bajo;
    if (b.hondura > a.hondura && k < b.hondura) return enUso ? pose : suya;
    if (b.hondura < a.hondura && k > b.hondura) return pose;
    return enUso ? entrePoses(pose, suya, s) : suya;
  });
}

/** `alMenos` son los milisegundos que necesita lo que cambia sin que se mueva la cámara. */
export function viajar(a: Vista, b: Vista, alMenos = 0): Viaje {
  const sube = b.levanta > a.levanta;
  const posa = b.levanta < a.levanta;
  const niveles = Math.abs(b.hondura - a.hondura);
  const seMueve =
    niveles > 0 ||
    a.poses.some((pose, k) => pose !== b.poses[k]) ||
    a.despieces.some((d, k) => d !== b.despieces[k]);
  /** Lo que se alarga por ir lejos: hasta lo que está al lado, nada. */
  const lejos = Math.max(
    0,
    ...a.poses.map((pose, k) => loQueHayQueAndar(pose, b.poses[k] ?? pose) - AL_LADO),
  );
  const trayecto = Math.max(
    alMenos,
    seMueve ? Math.min(COMO_MUCHO, POR_PIEZA + niveles * POR_NIVEL + lejos * POR_LEJOS) : 0,
  );
  const salida = sube ? DESPEGUE : 0;
  // Al volver, el papel espera a que la cámara casi haya llegado.
  const alPapel = posa ? Math.max(0, trayecto - 240) : 0;
  const duracion = Math.max(
    salida + trayecto,
    sube ? DURACION_AL_LEVANTAR : 0,
    posa ? alPapel + DURACION_AL_POSAR : 0,
  );
  const parte = (ms: number): number =>
    trayecto === 0 ? 1 : suave(Math.min(1, Math.max(0, (ms - salida) / trayecto)));
  return {
    duracion,
    parte,
    en: (ms) => {
      if (ms >= duracion) return b;
      const s = parte(ms);
      const { levanta, materia } = sube
        ? alLevantar(ms)
        : posa
          ? alPosar(ms - alPapel)
          : { levanta: 1, materia: 1 };
      return {
        // Se parte de lo que se está viendo, que puede ser un dibujo a medio levantar.
        levanta: sube
          ? mezcla(a.levanta, b.levanta, levanta)
          : posa
            ? mezcla(b.levanta, a.levanta, levanta)
            : a.levanta,
        materia: sube
          ? mezcla(a.materia, b.materia, materia)
          : posa
            ? mezcla(b.materia, a.materia, materia)
            : mezcla(a.materia, b.materia, s),
        hondura: mezcla(a.hondura, b.hondura, s),
        despieces: a.despieces.map((d, k) => mezcla(d, b.despieces[k] ?? d, s)),
        poses: camaras(a, b, s),
      };
    },
  };
}
