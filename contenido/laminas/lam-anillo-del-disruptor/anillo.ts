/** El anillo de `ejemplos/colas-y-contrapresion/anillo`, con ocho sitios, en los momentos que cuentan los recorridos. */
export const TAMANO = 8;
/** El resto de dividir entre ocho, que son los tres bits de abajo. */
export const sitioDe = (numero: number): number => numero & (TAMANO - 1);

export const SECUENCIAS = ['cursor', 'diario', 'copia', 'cuentas'] as const;
export type Secuencia = (typeof SECUENCIAS)[number];

export interface Momento extends Readonly<Record<Secuencia, number>> {
  /** La última que ha rellenado quien produce. Va una por delante del cursor hasta que la publica. */
  readonly rellena: number;
}

export const MOMENTOS = {
  mira: { rellena: 12, cursor: 12, diario: 12, copia: 11, cuentas: 9 },
  rellena: { rellena: 13, cursor: 12, diario: 12, copia: 11, cuentas: 9 },
  publica: { rellena: 13, cursor: 13, diario: 12, copia: 11, cuentas: 9 },
  apunta: { rellena: 13, cursor: 13, diario: 13, copia: 11, cuentas: 9 },
  copia: { rellena: 13, cursor: 13, diario: 13, copia: 13, cuentas: 9 },
  aplica: { rellena: 13, cursor: 13, diario: 13, copia: 13, cuentas: 13 },
  parada: { rellena: 13, cursor: 13, diario: 13, copia: 13, cuentas: 9 },
  sigue: { rellena: 17, cursor: 17, diario: 17, copia: 17, cuentas: 9 },
  espera: { rellena: 17, cursor: 17, diario: 17, copia: 17, cuentas: 9 },
  todo: { rellena: 13, cursor: 13, diario: 13, copia: 12, cuentas: 9 },
} as const satisfies Readonly<Record<string, Momento>>;
export type Cual = keyof typeof MOMENTOS;

/** Qué mensaje hay en cada sitio: el último que cayó ahí. */
export const loQueHay = ({ rellena }: Momento): readonly number[] =>
  Array.from({ length: TAMANO }, (_, sitio) => rellena - ((rellena - sitio) & (TAMANO - 1)));

/** El último número que se puede escribir sin pisar ninguna que falte por aplicar. */
export const hastaDonde = ({ cuentas }: Momento): number => cuentas + TAMANO;

/** La orden del ejemplo `rombo`. Cada campo lo escribe un hilo, y hasta entonces guarda lo del mensaje anterior de su sitio. */
export function laOrden(numero: number, { rellena, diario, copia }: Momento) {
  const deQuien = (llega: number): number => (llega >= numero ? numero : numero - TAMANO);
  const suya = deQuien(rellena);
  return {
    numero: suya,
    importe: suya % 100,
    apuntada_en: deQuien(diario),
    copiada_en: deQuien(copia),
  };
}
