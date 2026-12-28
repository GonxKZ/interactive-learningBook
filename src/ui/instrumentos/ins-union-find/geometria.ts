/**
 * Dónde cuelga cada elemento. Su columna es siempre la misma y su piso son los enlaces que hay hasta el jefe. A lo ancho
 * se cuenta en columnas y a lo alto, en pisos.
 */
import { alturaDe, profundidadDe } from '#dominio/instrumentos/ins-union-find/conjuntos.ts';
import type { Estado, Suceso } from '#dominio/instrumentos/ins-union-find/motor.ts';

export interface Punto {
  readonly x: number;
  readonly y: number;
}

/** Con tantos, dos seguidos no caben uno al lado del otro: los impares cuelgan medio piso más abajo. */
export const enZigzag = (cuantos: number): boolean => cuantos > 8;

export function sitioDe(padre: readonly number[], quien: number): Punto {
  const enSuPiso = !enZigzag(padre.length) ? 0.5 : quien % 2 === 0 ? 0.25 : 0.75;
  return { x: quien + 0.5, y: profundidadDe(padre, quien) + enSuPiso };
}

/** El piso más hondo al que se puede llegar con el rango puesto. */
const HASTA = 5;

/** Los pisos que se dibujan: con pocos elementos, los de la cadena más larga, para comparar las dos historias a la vez. */
export const pisosDe = (padre: readonly number[]): number =>
  Math.max(enZigzag(padre.length) ? HASTA : padre.length, alturaDe(padre) + 1);

/** De un elemento a aquel del que cuelga. Cruza de lado por la raya que separa los dos pisos, donde no hay nadie. */
export function hilo(abajo: Punto, arriba: Punto): string {
  const raya = Math.floor(abajo.y);
  return `M${abajo.x} ${abajo.y}C${abajo.x} ${raya} ${arriba.x} ${raya} ${arriba.x} ${arriba.y}`;
}

/** De la barra a un jefe. */
export const gancho = ({ x, y }: Punto): string => `M${x} 0V${y}`;

export interface Recorrido {
  /** Los elementos por los que se ha pasado en este paso. */
  readonly pisados: ReadonlySet<number>;
  /** Los que están ahora colgados de un sitio distinto. */
  readonly recolgados: ReadonlySet<number>;
  /** De qué colgaban esos hasta ahora, en el sitio en que estaban: de otro o de la barra. */
  readonly antiguos: readonly string[];
}

export function loRecorrido(
  { padre }: Estado,
  anterior: Estado | null,
  sucesos: readonly Suceso[],
): Recorrido {
  const antes = anterior?.padre ?? padre;
  const pisados = new Set(sucesos.flatMap((suceso) => (suceso.tipo === 'sube' ? suceso.camino : [])));
  const recolgados = new Set(padre.flatMap((de, quien) => (antes[quien] === de ? [] : [quien])));
  const antiguos = [...recolgados].map((quien) => {
    const [de = quien, sitio] = [antes[quien], sitioDe(antes, quien)];
    return de === quien ? gancho(sitio) : hilo(sitio, sitioDe(antes, de));
  });
  return { pisados, recolgados, antiguos };
}

/** Los saltos de una búsqueda, de un elemento al siguiente. */
export const saltosDe = (camino: readonly number[]): readonly (readonly [number, number])[] =>
  camino.slice(1).map((hacia, lugar) => [camino[lugar] ?? hacia, hacia]);
