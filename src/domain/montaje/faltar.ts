/**
 * Lo que se ve al quitar unas piezas: salen los hilos que las unen con lo demás, se levantan y se van, y de cada hilo
 * queda un cabo suelto en lo que sigue en su sitio.
 *
 * Aquí solo se dice cómo es el montaje en cada momento. El motor lleva cada sólido de uno a otro.
 */
import type { Falta } from '../anatomia/falta.ts';
import type { IdPieza } from '../compartido/identificadores.ts';
import { alReves, cuaternion, girar, largo, por, resta, suma } from './algebra.ts';
import { apartado, turnosDe } from './despiece.ts';
import { sinPiezas } from './sin-piezas.ts';
import type { Hoja, Montaje, Solido, V3 } from './montaje.ts';

/** `unida`, con sus hilos a la vista; `alzada`, despegándose; `ida`, cuando ya no está. */
export type Fase = 'unida' | 'alzada' | 'ida';

/** Lo que mide, en veces la distancia desde la que se mira: el radio de un hilo y lo que sube una pieza al irse. */
const RADIO = 0.0013;
const SUBE = 0.07;
/** Lo que se arquea un hilo entero, y lo que queda de él al cortarse, en veces su largo. */
const ARCO = 0.22;
const CABO = 0.2;

/**
 * El montaje en una fase, con cada nivel despiezado lo que diga `despieces`, de fuera adentro. Los hilos solo salen entre
 * piezas del mismo nivel que tienen cuerpo en él.
 */
export function conFalta(
  montaje: Montaje,
  { seVan, sueltas }: Pick<Falta, 'seVan' | 'sueltas'>,
  fase: Fase,
  despieces: readonly number[] = [],
): Montaje {
  const fuera = new Set(seVan);
  /** `queda` es lo que se pinta de un nivel, y `entero`, lo que había: el cabo mira hacia lo que ya no está. */
  const vestir = (queda: Montaje, entero: Montaje, k: number): Montaje => {
    const { dentro, solidos, ...resto } = queda;
    const alto = entero.pose.distancia * SUBE;
    const enSuSitio = solidos.map((solido) =>
      fase === 'alzada' && solido.pieza !== undefined && fuera.has(solido.pieza)
        ? subido(solido, alto)
        : solido,
    );
    return {
      ...resto,
      solidos: [...enSuSitio, ...hilosDe(entero, sueltas, fase, despieces[k] ?? 0)],
      // Si no, al faltar un turno las demás se moverían de su sitio en el despiece.
      turnos: turnosDelMontaje(entero),
      ...(dentro === undefined || entero.dentro === undefined
        ? {}
        : { dentro: { ...dentro, montaje: vestir(dentro.montaje, entero.dentro.montaje, k + 1) } }),
    };
  };
  return vestir(fase === 'ida' ? sinPiezas(montaje, fuera) : montaje, montaje, 0);
}

const turnosDelMontaje = ({ turnos, solidos }: Montaje): readonly number[] => turnos ?? turnosDe(solidos);

const subido = (solido: Solido, alto: number): Solido => {
  const en = suma(solido.en, [0, alto, 0]);
  return solido.forma === 'hilo'
    ? { ...solido, en, hasta: suma(solido.hasta, [0, alto, 0]) }
    : { ...solido, en };
};

/** La cara de arriba de un sólido, de la que puede salir un hilo. */
interface Cara {
  readonly solido: Solido;
  readonly centro: V3;
  /** Media cara, a lo ancho y a lo hondo. */
  readonly semi: readonly [x: number, z: number];
  /** Lo que la ha apartado el despiece. */
  readonly corrido: V3;
}
/** Hasta dónde se acerca al borde el sitio del que sale un hilo: en medio de la cara taparía lo que lleva escrito. */
const AL_BORDE = 0.85;

function hilosDe(
  montaje: Montaje,
  sueltas: Falta['sueltas'],
  fase: Fase,
  despiece: number,
): readonly Solido[] {
  const turnos = turnosDelMontaje(montaje);
  const caras = new Map<IdPieza, Cara[]>();
  for (const solido of montaje.solidos) {
    const { pieza, aparte = [0, 0, 0], turno = 0 } = solido;
    const cara = caraDeArriba(solido);
    if (pieza === undefined || cara === null) continue;
    const corrido = por(aparte, apartado(despiece, Math.max(0, turnos.indexOf(turno)), turnos.length));
    const suyas = caras.get(pieza);
    if (suyas === undefined) caras.set(pieza, [{ solido, corrido, ...cara }]);
    else suyas.push({ solido, corrido, ...cara });
  }
  const hilos = new Map<string, Solido>();
  for (const { queda, falta } of sueltas) {
    const id = `hilo-suelto/${queda}/${falta}`;
    const juntas = lasMasCercanas(caras.get(queda) ?? [], caras.get(falta) ?? []);
    if (juntas === null || hilos.has(id)) continue;
    const [de, a] = juntas;
    const en = resta(bordeHacia(de, a), de.corrido);
    const va = resta(resta(bordeHacia(a, de), de.corrido), en);
    const mide = largo(va);
    const entero = fase === 'unida';
    hilos.set(id, {
      id,
      forma: 'hilo',
      material: 'cobre',
      en,
      // El cabo se queda mirando hacia donde estaba lo que falta, un poco levantado.
      hasta: suma(en, entero ? va : [va[0] * CABO, Math.max(va[1] * CABO, mide * CABO * 0.4), va[2] * CABO]),
      radio: montaje.pose.distancia * RADIO,
      arco: mide * (entero ? ARCO : ARCO * CABO),
      // Va con la pieza que sigue ahí, también al despiezar.
      ...(de.solido.aparte === undefined ? {} : { aparte: de.solido.aparte, turno: de.solido.turno ?? 0 }),
    });
  }
  return [...hilos.values()];
}

const dondeEsta = ({ centro, corrido }: Cara): V3 => suma(centro, corrido);

function lasMasCercanas(unas: readonly Cara[], otras: readonly Cara[]): readonly [Cara, Cara] | null {
  let mejor: { readonly par: readonly [Cara, Cara]; readonly lejos: number } | null = null;
  for (const una of unas)
    for (const otra of otras) {
      const lejos = largo(resta(dondeEsta(una), dondeEsta(otra)));
      if (mejor === null || lejos < mejor.lejos) mejor = { par: [una, otra], lejos };
    }
  return mejor?.par ?? null;
}

/** El punto de una cara, cerca de su borde, que mira hacia otra. */
function bordeHacia(una: Cara, otra: Cara): V3 {
  const giro = cuaternion(una.solido.giro ?? [0, 0, 0]);
  const [x, , z] = girar(resta(dondeEsta(otra), dondeEsta(una)), alReves(giro));
  // No se pasa del centro de la otra: dos caras que se solapan se unen por donde están juntas.
  const cuanto = Math.min(1, (una.semi[0] / Math.abs(x)) * AL_BORDE, (una.semi[1] / Math.abs(z)) * AL_BORDE);
  return suma(dondeEsta(una), girar([x * cuanto, 0, z * cuanto], giro));
}

/** Dónde está la cara de arriba y lo que mide. `null` si es un hilo o una nube, de los que no se puede tirar. */
function caraDeArriba(solido: Solido): Pick<Cara, 'centro' | 'semi'> | null {
  if (solido.forma === 'hilo' || solido.forma === 'nube') return null;
  const { cuantas, paso } = solido.copias ?? { cuantas: [1, 1, 1], paso: [0, 0, 0] };
  const deLado = (cual: 0 | 1 | 2): number => paso[cual] * (cuantas[cual] - 1);
  const { medio, mide } =
    solido.forma === 'hoja' ? deLaHoja(solido.hoja) : { medio: [0, 0], mide: solido.mide };
  const [x = 0, z = 0] = medio;
  return {
    centro: suma(
      suma(solido.en, [deLado(0) / 2, deLado(1), deLado(2) / 2]),
      girar([x, mide[1], z], cuaternion(solido.giro ?? [0, 0, 0])),
    ),
    semi: [(mide[0] + Math.abs(deLado(0))) / 2, (mide[2] + Math.abs(deLado(2))) / 2],
  };
}

function deLaHoja({ contorno }: Hoja): { medio: readonly [x: number, z: number]; mide: V3 } {
  const [xs, zs] = [contorno.map(([x]) => x), contorno.map(([, z]) => z)];
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  return { medio: [(x0 + x1) / 2, (z0 + z1) / 2], mide: [x1 - x0, 0, z1 - z0] };
}
