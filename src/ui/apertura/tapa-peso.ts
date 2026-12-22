/**
 * Lo que pesa la tapa. Cerrada está a 0 grados y abierta del todo, a 180.
 *
 * Hay que levantarla: hasta que se pone de pie, si se suelta se vuelve a cerrar. A partir de ahí cae sola, el aire que
 * queda debajo la frena y se posa con un golpe pequeño. Está calculado con pasos fijos, así que tarda lo mismo en
 * todas las máquinas.
 */
export interface Tapa {
  readonly grados: number;
  /** En grados por segundo. */
  readonly velocidad: number;
}
export const CERRADA: Tapa = { grados: 0, velocidad: 0 };

/** Grados por segundo cada segundo que gana tumbada. La mitad de lo que ganaría de verdad, para que se vea caer. */
const PESO = 820;
/** A lo que la sube la mano, y hasta dónde la acompaña. */
const MANO = { velocidad: 150, tarda: 0.16, suelta: 98 } as const;
/** Grados que le quedan cuando empieza a notar el aire, y lo que la frena. */
const AIRE = { desde: 34, freno: 17 } as const;
const REBOTE = 0.16;
const PASO = 1 / 480;

const RADIAN = Math.PI / 180;

function paso({ grados, velocidad }: Tapa, laAbren: boolean): Tapa {
  const subiendo = laAbren && grados < MANO.suelta;
  const queda = velocidad > 0 ? 180 - grados : grados;
  const aire = queda < AIRE.desde ? AIRE.freno * (1 - queda / AIRE.desde) : 0;
  const empuje = subiendo
    ? (MANO.velocidad - velocidad) / MANO.tarda
    : -PESO * Math.cos(grados * RADIAN) - aire * velocidad;
  const nueva = velocidad + empuje * PASO;
  const llega = grados + nueva * PASO;
  if (llega >= 180) return { grados: 180, velocidad: nueva < 24 ? 0 : -nueva * REBOTE };
  if (llega <= 0) return { grados: 0, velocidad: subiendo || nueva > -24 ? 0 : -nueva * REBOTE };
  return { grados: llega, velocidad: nueva };
}

/** Cómo está al cabo de `segundos`. `laAbren` dice si la mano la está subiendo. */
export function mover(tapa: Tapa, segundos: number, laAbren: boolean): Tapa {
  let actual = tapa;
  for (let i = Math.round(segundos / PASO); i > 0; i -= 1) actual = paso(actual, laAbren);
  return actual;
}

export const reposa = ({ grados, velocidad }: Tapa): boolean =>
  velocidad === 0 && (grados === 0 || grados === 180);

/** Por dónde va la tapa si se la lleva cogida del borde: el dedo está en `x`, de 1 (cerrada) a −1 (abierta). */
export const enLaMano = (x: number): number => Math.acos(Math.min(1, Math.max(-1, x))) / RADIAN;
