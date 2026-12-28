/** Por dónde van los mensajes de una fila a la siguiente. En x, cada máquina ocupa 100; en y, de 0 a 100. */
import { MAQUINAS } from '#dominio/instrumentos/ins-configuraciones-bivalentes/ronda.ts';
import type { Maquina } from '#dominio/instrumentos/ins-configuraciones-bivalentes/ronda.ts';

export const ANCHO = 100 * MAQUINAS.length;
/** Lo que se separan los que salen de una máquina, y los que llegan. Con más, el más largo saldría de fuera de ella. */
const HUECO = 8;
/** Lo que ha andado un mensaje cuando se acaba el plazo, si llega tarde. */
const A_MEDIAS = 0.56;

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Sale por el lado de la máquina a la que va y llega por el lado de la que viene. */
function puntas(de: Maquina, a: Maquina): readonly [Punto, Punto] {
  const corre = (a - de) * HUECO;
  return [
    { x: 100 * de + 50 + corre, y: 0 },
    { x: 100 * a + 50 - corre, y: 100 },
  ];
}

/** Hasta dónde ha llegado el mensaje cuando se acaba el plazo. */
export function finDe(de: Maquina, a: Maquina, llega: boolean): Punto {
  const [sale, acaba] = puntas(de, a);
  const parte = llega ? 1 : A_MEDIAS;
  return { x: sale.x + (acaba.x - sale.x) * parte, y: 100 * parte };
}

export function cable(de: Maquina, a: Maquina, llega: boolean): string {
  const [sale] = puntas(de, a);
  const fin = finDe(de, a, llega);
  return `M${sale.x} ${sale.y}L${fin.x} ${fin.y}`;
}
