/** Dónde va cada cosa: el cable, doblado en vueltas, y la tensión de cada cifra según avanza. */
import { TENSIONES } from '#dominio/circuitos/conduccion.ts';
import { cuantasBien } from '#dominio/instrumentos/ins-niveles-logicos/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-niveles-logicos/motor.ts';

/** Los tramos que caben de lado a lado. El cable sigue por debajo, en sentido contrario. */
export const EN_CADA_VUELTA = 8;

export const cruzados = ({ recorrido }: Pick<Estado, 'recorrido'>): number => recorrido.length - 1;

export interface Lugar {
  readonly fila: number;
  readonly columna: number;
  readonly haciaAtras: boolean;
  /** Al acabar, el cable baja a la vuelta siguiente. */
  readonly dobla: boolean;
}

/** El sitio de un tramo, contando desde uno. */
export function lugarDe(numero: number, tramos: number): Lugar {
  const vuelta = Math.floor((numero - 1) / EN_CADA_VUELTA);
  const dentro = (numero - 1) % EN_CADA_VUELTA;
  const haciaAtras = vuelta % 2 === 1;
  return {
    fila: vuelta + 1,
    columna: haciaAtras ? EN_CADA_VUELTA - dentro : dentro + 1,
    haciaAtras,
    dobla: dentro === EN_CADA_VUELTA - 1 && numero < tramos,
  };
}

const altura = (mv: number): number => TENSIONES.vdd - mv;

/** La tensión de una cifra tramo a tramo, para `<path>`: una unidad por tramo y otra por milivoltio. */
export function trazaDe({ recorrido }: Pick<Estado, 'recorrido'>, cifra: number): string {
  return recorrido
    .flatMap((muestras, tramo): readonly string[] => {
      const muestra = muestras[cifra];
      if (muestra === undefined) return [];
      if (tramo === 0) return [`M0 ${altura(muestra.sale)}`];
      // Si no hay nadie que la escriba otra vez, sale como ha llegado.
      const limpia = muestra.sale === muestra.llega ? '' : `L${tramo} ${altura(muestra.sale)}`;
      return [`L${tramo} ${altura(muestra.llega)}${limpia}`];
    })
    .join('');
}

/** Entre qué tensiones puede llegar una cifra al final del tramo siguiente, o `null` si ya no queda cable. */
export function alcanceDe(
  estado: Pick<Estado, 'recorrido' | 'ruido' | 'tramos'>,
  cifra: number,
): { readonly desde: number; readonly hasta: number } | null {
  const sale = estado.recorrido.at(-1)?.[cifra]?.sale;
  if (sale === undefined || cruzados(estado) >= estado.tramos) return null;
  return { desde: Math.max(0, sale - estado.ruido), hasta: Math.min(TENSIONES.vdd, sale + estado.ruido) };
}

export function comoLlega(estado: Estado): string {
  const [total, bien, tramos] = [estado.mensaje.length, cuantasBien(estado), cruzados(estado)];
  // Al principio aún no hay nada que contar, y es cuando se pregunta qué son las rayas.
  if (tramos === 0) return 'Cada cifra sale en su raya de puntos.';
  const donde = `Tras ${tramos} ${tramos === 1 ? 'tramo' : 'tramos'}`;
  return `${donde}, ${bien === total ? `las ${total}` : `${bien} de ${total}`} bien.`;
}
