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

/** Lo que tarda la mano en olvidar cómo iba, en segundos, y lo más deprisa que la puede lanzar. */
const INERCIA = 0.04;
const TOPE = 700;

/** Cómo va después de que el dedo la haya llevado hasta ahí en `segundos`. */
export function llevar({ grados: antes, velocidad }: Tapa, grados: number, segundos: number): Tapa {
  if (segundos <= 0) return { grados, velocidad };
  const ahora = Math.max(-TOPE, Math.min(TOPE, (grados - antes) / segundos));
  // Cuenta el tiempo y no los avisos: el navegador puede dar muchos juntos o uno solo.
  const recuerda = Math.exp(-segundos / INERCIA);
  return { grados, velocidad: ahora + (velocidad - ahora) * recuerda };
}

/** Cómo sale de la mano si el dedo llevaba `segundos` sin moverse. */
export const soltada = ({ grados, velocidad }: Tapa, segundos: number): Tapa => ({
  grados,
  velocidad: velocidad * Math.exp(-segundos / INERCIA),
});

/** Por dónde va la tapa si se la lleva cogida del borde: el dedo está en `x`, de 1 (cerrada) a −1 (abierta). */
export const enLaMano = (x: number): number => Math.acos(Math.min(1, Math.max(-1, x))) / RADIAN;

/** A qué parte de la página del lomo tiene que llegar el dedo, y los grados que baja por segundo quien la trae de vuelta. */
const CERCA_DEL_LOMO = 1 / 3;
const DE_VUELTA = 60;

/**
 * Si al soltarla ahí la mano la acaba de abrir. Por su peso no se abriría hasta pasar de la vertical, y en una sola
 * página el dedo no llega más allá: el lomo está en el borde de la pantalla.
 */
export const laAcabaDeAbrir = ({ grados, velocidad }: Tapa): boolean =>
  grados > enLaMano(CERCA_DEL_LOMO) && velocidad > -DE_VUELTA;
