/** Dónde va cada número del árbol. Las dos medidas van de 0 a 1 para que el dibujo quepa en cualquier ancho. */
import { alturaDe, juntar, parejaQueToca } from '#dominio/instrumentos/ins-orden-de-suma/lectura.ts';
import type { Estado } from '#dominio/instrumentos/ins-orden-de-suma/lectura.ts';

export interface NodoColocado {
  readonly id: string;
  readonly x: number;
  /** 0 es la fila de los números escritos y 1, lo más alto a lo que llegará el árbol. */
  readonly y: number;
  /** Con muchos números escritos, uno de cada dos baja un escalón para que quepan. */
  readonly escalon: 0 | 1;
  /** Los que bajarían ese escalón aunque hubiera pocos, si la página es muy estrecha. */
  readonly alterno: 0 | 1;
  readonly valor: string;
  readonly redondeado: boolean;
  /** Todavía no lo ha usado ninguna suma. */
  readonly suelto: boolean;
}

export interface Rama {
  readonly clave: string;
  /** El de abajo. */
  readonly desde: NodoColocado;
  readonly hasta: NodoColocado;
}

/** Los números escritos que caben en una fila sin pisarse. */
const EN_UNA_FILA = 5;

/** Lo que queda si se sigue sumando con la misma manera. */
export function hastaElFinal(estado: Estado): Estado {
  const pareja = parejaQueToca(estado);
  return pareja === null ? estado : hastaElFinal(juntar(estado, ...pareja).estado);
}

/** Las plantas que tendrá el árbol acabado. No cambian mientras se suma. */
export function plantasDe(estado: Estado): number {
  const final = hastaElFinal(estado);
  return Math.max(1, ...final.raices.map((id) => alturaDe(final, id)));
}

export function arbolDe(
  estado: Estado,
  escribir: (valor: string) => string,
): { readonly nodos: readonly NodoColocado[]; readonly ramas: readonly Rama[] } {
  const plantas = plantasDe(estado);
  const hojas = estado.nodos.filter(({ hijos }) => hijos === null).length;
  const puestos = new Map<string, NodoColocado>();
  const ramas: Rama[] = [];
  for (const { id, valor, sinRedondear, hijos } of estado.nodos) {
    const debajo = (hijos ?? []).flatMap((hijo) => puestos.get(hijo) ?? []);
    const x =
      hijos === null
        ? (puestos.size + 0.5) / hojas
        : debajo.reduce((suma, hijo) => suma + hijo.x, 0) / Math.max(1, debajo.length);
    const alterno = hijos === null && puestos.size % 2 === 1 ? 1 : 0;
    const nodo: NodoColocado = {
      id,
      x,
      y: alturaDe(estado, id) / plantas,
      escalon: hojas > EN_UNA_FILA ? alterno : 0,
      alterno,
      valor: escribir(valor),
      redondeado: valor !== sinRedondear,
      suelto: estado.raices.includes(id),
    };
    puestos.set(id, nodo);
    ramas.push(...debajo.map((hijo) => ({ clave: `${hijo.id}-${id}`, desde: hijo, hasta: nodo })));
  }
  return { nodos: [...puestos.values()], ramas };
}
