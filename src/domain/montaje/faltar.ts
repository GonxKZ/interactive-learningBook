/**
 * Lo que se ve al quitar unas piezas: salen los hilos que las unen con lo demás, se levantan y se van, y de cada hilo
 * queda un cabo suelto en lo que sigue en su sitio.
 *
 * Aquí solo se dice cómo es el montaje en cada momento. El motor lleva cada sólido de uno a otro.
 */
import type { Falta } from '../anatomia/falta.ts';
import type { IdPieza } from '../compartido/identificadores.ts';
import { cuaternion, girar, largo, por, resta, suma } from './algebra.ts';
import { apartado, turnosDe } from './despiece.ts';
import { sinPiezas } from './sin-piezas.ts';
import type { Montaje, Solido, V3 } from './montaje.ts';

/** `unida`, con sus hilos a la vista; `alzada`, despegándose; `ida`, cuando ya no está. */
export type Fase = 'unida' | 'alzada' | 'ida';

/** Lo que mide, en veces la distancia desde la que se mira: el radio de un hilo y lo que sube una pieza al irse. */
const RADIO = 0.0016;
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

/** De dónde puede salir un hilo: el centro de la cara de arriba de un sólido. */
interface Punta {
  readonly solido: Solido;
  readonly en: V3;
  /** Lo que lo ha apartado el despiece. */
  readonly corrido: V3;
}

function hilosDe(
  montaje: Montaje,
  sueltas: Falta['sueltas'],
  fase: Fase,
  despiece: number,
): readonly Solido[] {
  const turnos = turnosDelMontaje(montaje);
  const puntas = new Map<IdPieza, Punta[]>();
  for (const solido of montaje.solidos) {
    const { pieza, aparte = [0, 0, 0], turno = 0 } = solido;
    const en = arribaDe(solido);
    if (pieza === undefined || en === null) continue;
    const corrido = por(aparte, apartado(despiece, Math.max(0, turnos.indexOf(turno)), turnos.length));
    const suyas = puntas.get(pieza);
    if (suyas === undefined) puntas.set(pieza, [{ solido, en, corrido }]);
    else suyas.push({ solido, en, corrido });
  }
  const hilos = new Map<string, Solido>();
  for (const { queda, falta } of sueltas) {
    const id = `hilo-suelto/${queda}/${falta}`;
    const juntas = lasMasCercanas(puntas.get(queda) ?? [], puntas.get(falta) ?? []);
    if (juntas === null || hilos.has(id)) continue;
    const [de, a] = juntas;
    const hasta = resta(suma(a.en, a.corrido), de.corrido);
    const va = resta(hasta, de.en);
    const mide = largo(va);
    const entero = fase === 'unida';
    hilos.set(id, {
      id,
      forma: 'hilo',
      material: 'cobre',
      en: de.en,
      // El cabo se queda mirando hacia donde estaba lo que falta, un poco levantado.
      hasta: entero
        ? hasta
        : suma(de.en, [va[0] * CABO, Math.max(va[1] * CABO, mide * CABO * 0.4), va[2] * CABO]),
      radio: montaje.pose.distancia * RADIO,
      arco: mide * (entero ? ARCO : ARCO * CABO),
      // Va con la pieza que sigue ahí, también al despiezar.
      ...(de.solido.aparte === undefined ? {} : { aparte: de.solido.aparte, turno: de.solido.turno ?? 0 }),
    });
  }
  return [...hilos.values()];
}

function lasMasCercanas(unas: readonly Punta[], otras: readonly Punta[]): readonly [Punta, Punta] | null {
  let mejor: { readonly par: readonly [Punta, Punta]; readonly lejos: number } | null = null;
  for (const una of unas)
    for (const otra of otras) {
      const lejos = largo(resta(suma(una.en, una.corrido), suma(otra.en, otra.corrido)));
      if (mejor === null || lejos < mejor.lejos) mejor = { par: [una, otra], lejos };
    }
  return mejor?.par ?? null;
}

/** El centro de la cara de arriba, o `null` si es un hilo o una nube, de los que no se puede tirar. */
function arribaDe(solido: Solido): V3 | null {
  const { en, giro, copias } = solido;
  if (solido.forma === 'hilo' || solido.forma === 'nube') return null;
  const { cuantas, paso } = copias ?? { cuantas: [1, 1, 1], paso: [0, 0, 0] };
  const enMedio: V3 = [
    en[0] + (paso[0] * (cuantas[0] - 1)) / 2,
    en[1] + paso[1] * (cuantas[1] - 1),
    en[2] + (paso[2] * (cuantas[2] - 1)) / 2,
  ];
  const alto: V3 = solido.forma === 'hoja' ? centroDeHoja(solido.hoja.contorno) : [0, solido.mide[1], 0];
  return suma(enMedio, giro === undefined ? alto : girar(alto, cuaternion(giro)));
}

function centroDeHoja(contorno: readonly (readonly [x: number, z: number])[]): V3 {
  const xs = contorno.map(([x]) => x);
  const zs = contorno.map(([, z]) => z);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, 0, (Math.min(...zs) + Math.max(...zs)) / 2];
}
