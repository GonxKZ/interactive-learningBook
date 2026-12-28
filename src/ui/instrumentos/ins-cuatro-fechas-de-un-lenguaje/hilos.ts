/**
 * Un hilo por ficha, de su puesto en la ordenación de antes al que tiene ahora. Dos hilos se cruzan si esos dos lenguajes
 * se han dado la vuelta, así que contar cruces es contar parejas.
 */
import { esFechada, LENGUAJES } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/lenguajes.ts';
import type { IdLenguaje } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/lenguajes.ts';
import { ordenar } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/motor.ts';
import type { Estado } from '#dominio/instrumentos/ins-cuatro-fechas-de-un-lenguaje/motor.ts';

export interface Hilo {
  readonly cual: IdLenguaje;
  /** Los dos puestos, contando desde cero. */
  readonly desde: number;
  readonly hasta: number;
  /** Si tiene las dos fechas. A los que les falta alguna no se les puede comparar. */
  readonly vale: boolean;
}

export interface Cruce {
  /** De 0, en la ordenación de antes, a 1, en la de ahora. */
  readonly x: number;
  /** En renglones, desde el de arriba. */
  readonly y: number;
}

/**
 * `anterior` es la pila antes de este paso. Si estaba ordenada por la fecha de antes, cada hilo sale del renglón en el que
 * se ha visto su ficha. Si en este paso solo se ha puesto o quitado una, se comparan las dos ordenaciones de las que hay.
 */
export function hilosDe(
  { orden, por, antes }: Estado,
  anterior: Pick<Estado, 'orden' | 'por'> | null,
): readonly Hilo[] {
  if (por === null) return [];
  const seHaVisto = anterior !== null && anterior.por === antes;
  if (antes === null)
    return seHaVisto
      ? orden.map((cual, hasta) => ({ cual, desde: anterior.orden.indexOf(cual), hasta, vale: false }))
      : [];
  const venian = seHaVisto ? anterior.orden : ordenar(orden, antes);
  const vale = (cual: IdLenguaje): boolean => {
    const { marcas } = LENGUAJES[cual];
    return esFechada(marcas[por]) && esFechada(marcas[antes]);
  };
  // Los que empataban se cambian el sitio entre ellos si hace falta: dos hilos con la misma fecha no se cruzan.
  const suyos = venian.flatMap((cual, puesto) => (vale(cual) ? [puesto] : []));
  const enSuSitio = new Map(
    ordenar(
      orden.filter((cual) => vale(cual)),
      antes,
    ).map((cual, i) => [cual, suyos[i]]),
  );
  return orden.map((cual, hasta) => ({
    cual,
    desde: enSuSitio.get(cual) ?? venian.indexOf(cual),
    hasta,
    vale: vale(cual),
  }));
}

/** Lo que lleva subido o bajado un hilo a esa altura: sale y llega de lado, y en medio va casi recto. */
const curva = (x: number): number => x * x * (3 - 2 * x);

/** A qué altura ha hecho esa parte del camino. */
function alReves(parte: number): number {
  let [a, b] = [0, 1];
  for (let i = 0; i < 24; i += 1) {
    const medio = (a + b) / 2;
    if (curva(medio) < parte) a = medio;
    else b = medio;
  }
  return (a + b) / 2;
}

/** Dónde se cruzan los hilos que valen, dos a dos. */
export function crucesDe(hilos: readonly Hilo[]): readonly Cruce[] {
  const validos = hilos.filter(({ vale }) => vale);
  return validos.flatMap((uno, i) =>
    validos.slice(i + 1).flatMap((otro): readonly Cruce[] => {
      const [antes, ahora] = [uno.desde - otro.desde, uno.hasta - otro.hasta];
      if (antes * ahora >= 0) return [];
      const parte = antes / (antes - ahora);
      return [{ x: alReves(parte), y: uno.desde + (uno.hasta - uno.desde) * parte }];
    }),
  );
}

/** El trazo de un hilo en un dibujo de `ancho` puntos en el que cada renglón mide `alto`. */
export function trazoDe({ desde, hasta }: Hilo, ancho: number, alto: number): string {
  const [y0, y1] = [(desde + 0.5) * alto, (hasta + 0.5) * alto];
  if (y0 === y1) return `M0 ${y0}H${ancho}`;
  // Con los tirantes a un tercio, la curva de Bézier es justo la de arriba.
  return `M0 ${y0}C${ancho / 3} ${y0} ${(ancho * 2) / 3} ${y1} ${ancho} ${y1}`;
}
