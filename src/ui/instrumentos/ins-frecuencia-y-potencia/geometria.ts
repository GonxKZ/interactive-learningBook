/**
 * La potencia como un área. Cada núcleo es un bloque tan ancho como el cuadrado de la tensión y tan alto como la
 * frecuencia, así que su superficie son los vatios. Los bloques se apilan: la altura de la pila es el trabajo, y encima
 * va lo que se escapa. El límite de calor es otra superficie, y con ese mismo ancho llega hasta cierta altura.
 */
import {
  consumo,
  tensionPara,
  trabajoPorSegundo,
} from '#dominio/instrumentos/ins-frecuencia-y-potencia/modelo.ts';
import type { Estado } from '#dominio/instrumentos/ins-frecuencia-y-potencia/motor.ts';

/** Diez vatios por voltio al cuadrado y gigahercio, que es la cuenta del modelo. */
const VATIOS_POR_AREA = 10;

/** La escala no baja de aquí, para que dos procesadores que caben se midan con la misma regla. */
const ALTO_MINIMO = 14;

export interface Pila {
  /** El cuadrado de la tensión, en V². */
  readonly ancho: number;
  /** Alturas, en miles de millones de ciclos por segundo entre todos los núcleos. */
  readonly trabajo: number;
  readonly fuga: number;
  /** Hasta dónde cabe con este ancho. */
  readonly techo: number;
  /** Lo que mide la regla de arriba abajo. */
  readonly regla: number;
  readonly cabe: boolean;
}

export function pilaDe(estado: Estado): Pila {
  const ancho = (tensionPara(estado.frecuencia) / 1000) ** 2;
  const alturaDe = (milivatios: number): number => milivatios / 1000 / VATIOS_POR_AREA / ancho;
  const { fuga, total } = consumo(estado);
  const trabajo = trabajoPorSegundo(estado) / 1000;
  const pila = trabajo + alturaDe(fuga);
  return {
    ancho,
    trabajo,
    fuga: alturaDe(fuga),
    techo: alturaDe(estado.limite),
    regla: Math.max(ALTO_MINIMO, Math.ceil(pila * 1.06)),
    cabe: total <= estado.limite,
  };
}

const PASOS = [2, 5, 10, 20] as const;

/** Las rayas de la regla: de dos en dos, y más separadas si la pila es muy alta. */
export function rayasDe(regla: number): readonly number[] {
  const paso = PASOS.find((uno) => regla / uno <= 7) ?? 20;
  return Array.from({ length: Math.floor(regla / paso) + 1 }, (_, i) => i * paso);
}

/** El cuadrado de la tensión más alta que puede pedir este procesador: lo más ancha que llega a ser la pila. */
export const ANCHO_MAXIMO = (tensionPara(5600) / 1000) ** 2;
