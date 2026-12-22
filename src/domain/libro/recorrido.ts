/**
 * El recorrido por una lámina: en qué piezas se para, desde dónde se mira cada una y cómo se va de una a otra.
 *
 * El autor escribe una lista de paradas, que es el orden en que se cuenta. El lector las sigue o toca cualquier pieza
 * en cualquier momento, también a mitad de otro viaje. Por eso un viaje no va de una parada a la siguiente: va de lo
 * que se está viendo a donde se quiera ir. Todo es función del tiempo, y grabar un vídeo es pedir instantes.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Montaje, Pose, V3 } from '../montaje/montaje.ts';
import { alLevantar, alPosar, DURACION_AL_LEVANTAR, DURACION_AL_POSAR } from './levantamiento.ts';
import type { Mandos } from './levantamiento.ts';

export interface RotuloImpreso {
  /** Dónde se escribe, en tantos por ciento del dibujo. */
  readonly en: readonly [x: number, y: number];
  /** Lo mismo en la estampa del teléfono. Si falta, allí no se escribe. */
  readonly enEstrecho?: readonly [x: number, y: number];
  /** El punto de la pieza al que llega su línea, con la lámina cerrada. */
  readonly senala: V3;
}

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
  /**
   * Si está, el lector puede cogerla con la mano. Dice qué otras piezas de su mismo ejemplar van detrás y cuánto:
   * 0 se quedan y 1 van con ella.
   */
  readonly suelta?: Readonly<Record<IdPieza, number>>;
  /** Punto de la pieza del que sale el hilo de su nombre. Si falta, no se rotula. */
  readonly ancla?: V3;
  /** Su nombre en la estampa. Si falta, en reposo no se rotula. */
  readonly rotulo?: RotuloImpreso;
}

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

/** De una cámara a otra. Se acerca siempre al mismo ritmo y lo que se busca cruza la pantalla en línea recta. */
export function entrePoses(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const distancia = a.distancia ** (1 - t) * b.distancia ** t;
  const cambio = a.distancia - b.distancia;
  const cuanto = Math.abs(cambio) < a.distancia * 1e-3 ? t : (a.distancia - distancia) / cambio;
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
}

/** Una lámina: el orden en que se cuentan sus piezas y los casos que se pueden ver ocurrir en ella. */
export interface Guion extends Trazado {
  /** Desde dónde está grabada la estampa, a lo ancho del libro y en una página estrecha. */
  readonly reposo: { readonly ancho: Pose; readonly estrecho: Pose };
  /** Por el nombre de su recorrido, con una parada para cada uno de sus pasos. */
  readonly casos: Readonly<Record<string, Trazado>>;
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

/** Las mismas paradas, desde donde caben en una página estrecha. */
export const enEstrecho = (paradas: readonly Parada[]): readonly Parada[] =>
  paradas.map((parada) =>
    parada.poseEstrecha === undefined ? parada : { ...parada, pose: parada.poseEstrecha },
  );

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
  const trayecto = Math.max(alMenos, seMueve ? Math.min(COMO_MUCHO, POR_PIEZA + niveles * POR_NIVEL) : 0);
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
