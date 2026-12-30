/**
 * Un árbol de van Emde Boas para números de 4 bits. Los dos de la izquierda dicen el grupo y los otros
 * dos, cuál es dentro de él. Cada grupo es otro árbol, para números de 2 bits, y el resumen también.
 */
export interface Arbol {
  readonly bits: number;
  readonly menor: number;
  readonly mayor: number;
  /** Qué grupos tienen algo. Es `null` si no hay ninguno. */
  readonly resumen: Arbol | null;
  readonly grupos: ReadonlyMap<number, Arbol>;
}

export const BITS = 4;
export const UNIVERSO = 2 ** BITS;
export const GRUPOS = 4;

const bajosDe = (bits: number): number => Math.floor(bits / 2);

export const grupoDe = (x: number, bits = BITS): number => x >> bajosDe(bits);
export const dentroDe = (x: number, bits = BITS): number => x & (2 ** bajosDe(bits) - 1);

/** El menor se queda arriba y no baja a ningún grupo. */
export function construir(numeros: readonly number[], bits = BITS): Arbol | null {
  const [menor, ...demas] = [...new Set(numeros)].sort((uno, otro) => uno - otro);
  if (menor === undefined) return null;
  const mayor = demas.at(-1) ?? menor;
  const grupos = new Map<number, Arbol>();
  if (bits > 1)
    for (const grupo of new Set(demas.map((x) => grupoDe(x, bits)))) {
      const suyo = construir(
        demas.filter((x) => grupoDe(x, bits) === grupo).map((x) => dentroDe(x, bits)),
        bajosDe(bits),
      );
      if (suyo !== null) grupos.set(grupo, suyo);
    }
  return { bits, menor, mayor, grupos, resumen: construir([...grupos.keys()], bits - bajosDe(bits)) };
}

export type Caso =
  'vacio' | 'antes-del-menor' | 'despues-del-mayor' | 'es-el-mayor' | 'en-su-grupo' | 'en-otro';

/** Un árbol por el que se pasa, y qué se decide al mirarlo. */
export interface Visita {
  /** `raiz`, `resumen` o `grupo-2`. Los árboles de un bit llevan el nombre del que los contiene. */
  readonly donde: string;
  readonly bits: number;
  readonly x: number;
  readonly caso: Caso;
  readonly menor: number | null;
  readonly mayor: number | null;
}

export interface Busqueda {
  readonly sale: number | null;
  readonly visitas: readonly Visita[];
}

/** El menor de los que son mayores que `x`. */
export function siguienteEn(arbol: Arbol | null, x: number, donde = 'raiz', bits = BITS): Busqueda {
  const mirar = (caso: Caso): Visita => ({
    donde,
    bits,
    x,
    caso,
    menor: arbol?.menor ?? null,
    mayor: arbol?.mayor ?? null,
  });
  if (arbol === null) return { sale: null, visitas: [mirar('vacio')] };
  const { menor, mayor, resumen, grupos } = arbol;
  if (x < menor) return { sale: menor, visitas: [mirar('antes-del-menor')] };
  if (x >= mayor) return { sale: null, visitas: [mirar('despues-del-mayor')] };
  if (bits === 1) return { sale: mayor, visitas: [mirar('es-el-mayor')] };
  const [bajos, altos] = [bajosDe(bits), bits - bajosDe(bits)];
  const arriba = donde === 'raiz';
  const grupo = grupoDe(x, bits);
  const dentro = dentroDe(x, bits);
  const suyo = grupos.get(grupo);
  if (suyo !== undefined && dentro < suyo.mayor) {
    const { sale, visitas } = siguienteEn(suyo, dentro, arriba ? `grupo-${grupo}` : donde, bajos);
    return {
      sale: sale === null ? null : grupo * 2 ** bajos + sale,
      visitas: [mirar('en-su-grupo'), ...visitas],
    };
  }
  const { sale: otro, visitas } = siguienteEn(resumen, grupo, arriba ? 'resumen' : donde, altos);
  const primero = otro === null ? undefined : grupos.get(otro)?.menor;
  return {
    sale: otro === null || primero === undefined ? null : otro * 2 ** bajos + primero,
    visitas: [mirar('en-otro'), ...visitas],
  };
}
