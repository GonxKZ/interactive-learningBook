/** Las rayas de cada página en el reloj. A lo ancho se cuenta en horas y a lo alto, en renglones. */
import { enOrden } from '#dominio/instrumentos/ins-recorridos/recorrido.ts';
import type { Mirado } from '#dominio/instrumentos/ins-recorridos/recorrido.ts';
import type { Estado } from '#dominio/instrumentos/ins-recorridos/motor.ts';
import { PAGINAS } from '#dominio/instrumentos/ins-recorridos/wiki.ts';
import type { Pagina } from '#dominio/instrumentos/ins-recorridos/wiki.ts';

export const HORAS = 2 * PAGINAS.length;

/** El centro de la columna de una hora. */
const enHora = (hora: number): number => hora - 0.5;

export interface Raya {
  readonly pagina: Pagina;
  readonly entra: number | null;
  /** Hasta dónde llega: donde se cerró o, si sigue abierta, hasta ahora. */
  readonly llega: number;
  readonly abierta: boolean;
}

/** Una por renglón, en el orden en que se abrieron. */
export const rayasDe = (estado: Estado): readonly Raya[] =>
  enOrden(estado).map((pagina) => {
    const [entra, sale] = [estado.entrada[pagina], estado.salida[pagina]];
    return {
      pagina,
      entra: entra === null ? null : enHora(entra),
      llega: sale === null ? estado.hora : enHora(sale),
      abierta: entra !== null && sale === null,
    };
  });

/** Lo que baja de la raya de una página a la de otra a la que se ha llegado por un enlace suyo. */
export function bajadas(estado: Estado): readonly string[] {
  const orden = enOrden(estado);
  return estado.mirados.flatMap(({ de, a, clase }) => {
    const entra = estado.entrada[a];
    if (clase !== 'arbol' || entra === null) return [];
    return [`M${enHora(entra)} ${orden.indexOf(de) + 0.5}V${orden.indexOf(a) + 0.5}`];
  });
}

export interface Salto {
  readonly traza: string;
  readonly x: number;
  readonly y: number;
  readonly mira: 'arriba' | 'izquierda';
}

/**
 * Un enlace que no lleva a nada nuevo, en el momento en que se mira. Si la página sigue abierta, sube hasta su raya. Si
 * ya se cerró, llega a su renglón y retrocede hasta donde acaba.
 */
export function saltoDe(estado: Estado, { de, a, clase }: Mirado): Salto | null {
  if (clase === 'arbol') return null;
  const orden = enOrden(estado);
  const [sale, llega] = [orden.indexOf(de) + 0.5, orden.indexOf(a) + 0.5];
  const ahora = estado.hora;
  const cerro = estado.salida[a];
  if (cerro === null) return { traza: `M${ahora} ${sale}V${llega}`, x: ahora, y: llega, mira: 'arriba' };
  const fin = enHora(cerro);
  return { traza: `M${ahora} ${sale}V${llega}H${fin}`, x: fin, y: llega, mira: 'izquierda' };
}
