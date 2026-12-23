/**
 * En el libro, una lámina que no cabe en una página sigue en la otra, y el navegador da de cada trozo su caja, una al
 * lado de otra. Aquí se vuelven a juntar uno debajo de otro, que es como se cuentan los sitios dentro de la lámina.
 */
import type { Caja } from './toma.ts';

/** Las cajas de los trozos de un elemento, de arriba abajo. Si no se ha partido, una. */
export const trozosDe = (elemento: Element): readonly Caja[] =>
  [...elemento.getClientRects()].map(({ x, y, width: ancho, height: alto }) => ({ x, y, ancho, alto }));

/** Lo que ocupan todas, como si fueran una. */
function envolver(cajas: readonly Caja[]): Caja {
  const [x, y] = [Math.min(...cajas.map((una) => una.x)), Math.min(...cajas.map((una) => una.y))];
  return {
    x,
    y,
    ancho: Math.max(...cajas.map((una) => una.x + una.ancho)) - x,
    alto: Math.max(...cajas.map((una) => una.y + una.alto)) - y,
  };
}

export interface EnSuTrozo {
  /** El trozo de la lámina en el que está. */
  readonly trozo: Caja;
  /** Lo que miden, juntos, los trozos de antes. */
  readonly antes: number;
}

/** Lo que comparten a lo ancho: dos páginas están una al lado de la otra. */
const comparten = (una: Caja, otra: Caja): number =>
  Math.min(una.x + una.ancho, otra.x + otra.ancho) - Math.max(una.x, otra.x);

/** El trozo en el que está esa caja o, si no está en ninguno, el que tiene más cerca. `null`, si no hay trozos. */
export function trozoCon(trozos: readonly Caja[], caja: Caja): EnSuTrozo | null {
  const [primero] = trozos;
  if (primero === undefined) return null;
  let elegido: EnSuTrozo = { trozo: primero, antes: 0 };
  let antes = 0;
  for (const trozo of trozos) {
    if (comparten(trozo, caja) > comparten(elegido.trozo, caja)) elegido = { trozo, antes };
    antes += trozo.alto;
  }
  return elegido;
}

/**
 * La caja de una pieza en la página en la que empieza. La que ocupa varios renglones tiene una caja en cada uno, y la que
 * se ha partido entre dos páginas, una en cada página: de esas solo cuentan las de la primera.
 */
export function cajaEn(trozos: readonly Caja[], cajas: readonly Caja[]): Caja | null {
  const [primera] = cajas;
  if (primera === undefined) return null;
  const suyo = trozoCon(trozos, primera)?.trozo;
  return envolver(cajas.filter((una) => trozoCon(trozos, una)?.trozo === suyo));
}

/** Dónde estaría esa caja si la lámina no se hubiera partido, contando desde su esquina. */
export function juntar(trozos: readonly Caja[], caja: Caja): Caja {
  const suyo = trozoCon(trozos, caja);
  if (suyo === null) return caja;
  const { trozo, antes } = suyo;
  return { ...caja, x: caja.x - trozo.x, y: caja.y - trozo.y + antes };
}
