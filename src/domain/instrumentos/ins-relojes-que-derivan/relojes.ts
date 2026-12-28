/**
 * Dos relojes que no van a su hora. Cada uno se adelanta o se atrasa un poco cada segundo, y de vez en cuando le pregunta la
 * hora a un servidor. La respuesta tampoco es exacta: se equivoca en la mitad de lo que se diferencian la ida y la vuelta.
 */
export const QUIENES = ['ana', 'bea'] as const;
export type Quien = (typeof QUIENES)[number];

/** En partes por millón. Una es un microsegundo de error cada segundo. */
export const DERIVAS = [-50, -20, 0, 20, 50] as const;
export type Deriva = (typeof DERIVAS)[number];

/** Cada paso son diez minutos. */
export const MINUTOS_POR_PASO = 10;
export const PASOS = 24;
/** Cada cuántos minutos preguntan. Cero es nunca. */
export const CADA = [0, 120, 60, 10] as const;
export type Cada = (typeof CADA)[number];

/** Milisegundos que se aparta un reloj en unos minutos. */
export const seAparta = (deriva: number, minutos: number): number => (deriva * minutos * 60) / 1000;

/** Las ocho preguntas de `ntp.py`: milisegundos de ida y de vuelta. */
export const PREGUNTAS = [
  { ida: 9.9, vuelta: 12.1 },
  { ida: 13.5, vuelta: 21.1 },
  { ida: 12.1, vuelta: 19.3 },
  { ida: 4.2, vuelta: 7.8 },
  { ida: 21.2, vuelta: 10.3 },
  { ida: 17.9, vuelta: 4.7 },
  { ida: 7.8, vuelta: 5.7 },
  { ida: 8.7, vuelta: 9.1 },
] as const;
/** Lo que se equivoca la respuesta. Quien pregunta no puede saberlo. */
export const seEquivoca = ({ ida, vuelta }: { readonly ida: number; readonly vuelta: number }): number =>
  (ida - vuelta) / 2;

export interface Relojes {
  readonly derivas: Readonly<Record<Quien, Deriva>>;
  readonly cada: Cada;
}
/** Si en este paso toca preguntar. */
export const toca = ({ cada }: Relojes, paso: number): boolean =>
  cada > 0 && paso > 0 && (paso * MINUTOS_POR_PASO) % cada === 0;

/** Lo que marca de más un reloj en cada paso, en milisegundos, y lo que marcaba justo antes de preguntar. */
export interface Momento {
  readonly antes: number;
  readonly desfase: number;
}
export function trazo(relojes: Relojes, quien: Quien, hasta: number): readonly Momento[] {
  const momentos: Momento[] = [{ antes: 0, desfase: 0 }];
  // Bea hace las preguntas por la mitad de la lista, para que no les pase a las dos lo mismo.
  let preguntas = quien === 'ana' ? 0 : PREGUNTAS.length / 2;
  for (let paso = 1; paso <= hasta; paso += 1) {
    const antes = (momentos[paso - 1]?.desfase ?? 0) + seAparta(relojes.derivas[quien], MINUTOS_POR_PASO);
    const pregunta = PREGUNTAS[preguntas % PREGUNTAS.length];
    if (!toca(relojes, paso) || pregunta === undefined) momentos.push({ antes, desfase: antes });
    else {
      momentos.push({ antes, desfase: seEquivoca(pregunta) });
      preguntas += 1;
    }
  }
  return momentos;
}
/** Cuánto marca de más Bea que Ana. */
export const seSeparan = (relojes: Relojes, paso: number): number =>
  (trazo(relojes, 'bea', paso).at(-1)?.desfase ?? 0) - (trazo(relojes, 'ana', paso).at(-1)?.desfase ?? 0);
/** Lo más que han estado separados. */
export const loMas = (relojes: Relojes, hasta: number): number => {
  const [ana, bea] = [trazo(relojes, 'ana', hasta), trazo(relojes, 'bea', hasta)];
  return Math.max(...ana.map(({ antes }, i) => Math.abs((bea[i]?.antes ?? 0) - antes)));
};
/** Lo que pasa entre un mensaje del foro y su respuesta. */
export const ENTRE_MENSAJES = 10;
