/**
 * El recorrido por una lámina: en qué piezas se para, desde dónde se mira cada una y cómo se va de una a otra.
 *
 * Lo escribe el autor como una lista de paradas. Aquí se convierte en una función del avance: para cada valor dice
 * cómo está todo, así que ir, volver, arrastrar o grabar es dar valores.
 */
import type { IdPieza } from '../compartido/identificadores.ts';
import type { Montaje, Pose, V3 } from '../montaje/montaje.ts';
import { alLevantar, DURACION_AL_LEVANTAR } from './levantamiento.ts';
import type { Mandos } from './levantamiento.ts';

export interface Parada {
  readonly pieza: IdPieza;
  /** En qué montaje está: 0 el de fuera, 1 el que hay dentro, y así. De una parada a otra se baja uno como mucho. */
  readonly nivel: number;
  /** Cuánto está separado ese montaje al llegar, de 0 a 1. Si falta, como en la parada anterior. */
  readonly despiece?: number;
  /** Desde dónde se mira. Si falta, la pose del montaje. */
  readonly pose?: Pose;
  /** Punto de la pieza del que sale el hilo de su nombre. Si falta, el centro de lo que se mira. */
  readonly ancla?: V3;
}

export interface Vista extends Mandos {
  readonly hondura: number;
  /** Un número y una cámara por nivel. */
  readonly despieces: readonly number[];
  readonly poses: readonly Pose[];
  /** Puesto de la parada de la que se habla. */
  readonly presente: number;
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

/** Lo que se cuenta y se ve en una lámina, de la primera parada a la última. */
export interface Guion {
  readonly paradas: readonly Parada[];
  /** El montaje, tal como está en esa parada. Para la misma parada devuelve siempre los mismos sólidos. */
  readonly montajeEn: (parada: number) => Montaje;
}

/** Cómo está cada nivel al llegar a una parada, contando lo que han dejado hecho las anteriores. */
function alLlegar(puesto: number, paradas: readonly Parada[], poses: readonly Pose[]): Pick<Vista, 'despieces' | 'poses'> {
  const despieces = poses.map(() => 0);
  const miradas = [...poses];
  for (const { nivel, despiece, pose } of paradas.slice(0, puesto + 1)) {
    if (despiece !== undefined) despieces[nivel] = despiece;
    miradas[nivel] = pose ?? poses[nivel] ?? { mira: [0, 0, 0], distancia: 1, grados: 0, altura: 45 };
  }
  // Los niveles a los que aún no se ha bajado esperan ya con la cámara de su primera parada.
  poses.forEach((_, nivel) => {
    const primera = paradas.findIndex((parada) => parada.nivel === nivel);
    const suya = paradas[primera]?.pose;
    if (primera > puesto && suya !== undefined) miradas[nivel] = suya;
  });
  return { despieces, poses: miradas };
}

export function vistaEn(avance: number, paradas: readonly Parada[], poses: readonly Pose[]): Vista {
  const { levanta, materia } = alLevantar(Math.min(1, Math.max(0, avance)) * DURACION_AL_LEVANTAR);
  const sitio = Math.min(paradas.length - 1, Math.max(0, avance - 1));
  const desde = Math.floor(sitio);
  const t = sitio - desde;
  const [a, b] = [paradas[desde], paradas[desde + 1]];
  const aqui = alLlegar(desde, paradas, poses);
  const comun = { levanta, materia, presente: Math.round(sitio) };
  if (avance < 1) {
    // Al levantarse va de la cámara de la estampa a la de la primera parada.
    const crece = suave(Math.max(0, avance));
    return { ...comun, ...aqui, hondura: 0, poses: aqui.poses.map((pose, k) => entrePoses(poses[k] ?? pose, pose, crece)) };
  }
  if (a === undefined || b === undefined || t === 0) return { ...comun, ...aqui, hondura: a?.nivel ?? 0 };
  const alli = alLlegar(desde + 1, paradas, poses);
  const s = suave(t);
  return {
    ...comun,
    hondura: mezcla(a.nivel, b.nivel, s),
    despieces: aqui.despieces.map((d, k) => mezcla(d, alli.despieces[k] ?? d, t)),
    poses: aqui.poses.map((pose, k) => (a.nivel === b.nivel ? entrePoses(pose, alli.poses[k] ?? pose, s) : pose)),
  };
}
