/**
 * La rueda del ratón y el trackpad pasan una hoja por empujón. Un trackpad sigue mandando avisos cuando los
 * dedos ya se han levantado, cada vez más flojos y durante segundo y medio o más: esa inercia no es otro
 * empujón. Una rueda que gira sin parar manda siempre la misma fuerza, y sí sigue pasando hojas.
 */
export interface Rueda {
  /** Cuándo llegó el último aviso y cuándo se pasó la última hoja, en milisegundos. */
  readonly ultimo: number;
  readonly pasada: number;
  /** Si este empujón ya ha pasado su hoja. */
  readonly gastado: boolean;
  /** Lo más fuerte que ha llegado este empujón, y lo más flojo desde entonces. */
  readonly cima: number;
  readonly valle: number;
}

export const RUEDA_QUIETA: Rueda = {
  ultimo: Number.NEGATIVE_INFINITY,
  pasada: Number.NEGATIVE_INFINITY,
  gastado: false,
  cima: 0,
  valle: 0,
};

/** Un silencio así de largo, en milisegundos, separa un empujón del siguiente. */
const SILENCIO = 140;
/** Lo que tarda en pasar otra hoja una rueda que no para. */
const SIN_PARAR = 800;
/** Lo que tarda en poder empezar un empujón encima de la inercia del anterior. */
const ENCIMA = 300;
/** Por debajo de esto, en píxeles, es un roce. */
const ROCE = 4;

/** `fuerza` es lo que se habría desplazado la página, sin signo. */
export function girar(rueda: Rueda, fuerza: number, cuando: number): Rueda & { readonly pasa: boolean } {
  const desde = cuando - rueda.pasada;
  const empieza =
    cuando - rueda.ultimo > SILENCIO ||
    (desde > SIN_PARAR && fuerza >= rueda.cima) ||
    (desde > ENCIMA && fuerza > 2.5 * rueda.valle + 10);
  const gastado = rueda.gastado && !empieza;
  const pasa = !gastado && fuerza >= ROCE;
  const sube = empieza || fuerza > rueda.cima;
  return {
    ultimo: cuando,
    pasada: pasa ? cuando : rueda.pasada,
    gastado: gastado || pasa,
    cima: sube ? fuerza : rueda.cima,
    valle: sube ? fuerza : Math.min(rueda.valle, fuerza),
    pasa,
  };
}
