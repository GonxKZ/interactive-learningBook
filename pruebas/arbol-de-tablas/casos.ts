/**
 * Los repartos de páginas con los que se compara `ins-arbol-de-tablas` con Linux.
 *
 * La misma semilla da siempre el mismo caso, así que basta con guardar lo que contestó Linux.
 */
import { crearAzar, tirarEntero } from '#dominio/azar/azar.ts';
import { tablasPara } from '#dominio/instrumentos/ins-arbol-de-tablas/arbol.ts';

/** Líneas de la primera tabla en las que un proceso recién nacido no tiene nada. */
const PRIMERA = 1;
const ULTIMA = 80;
const EN_UNA_LINEA = 512 ** 3;

export function casoDe(semilla: number): readonly number[] {
  let azar = crearAzar(semilla);
  const entre = (minimo: number, maximo: number): number => {
    const { valor, azar: siguiente } = tirarEntero(azar, minimo, maximo);
    azar = siguiente;
    return valor;
  };
  const paginas = new Set<number>();
  for (let grupo = entre(1, 5); grupo > 0; grupo -= 1) {
    const linea = entre(PRIMERA, ULTIMA);
    // Cerca de donde cambia la tabla, que es donde se esconden los errores.
    const borde = entre(0, 511) * 512 ** entre(0, 2) + entre(-3, 3);
    const desde = linea * EN_UNA_LINEA + Math.max(0, borde);
    const salto = [1, 1, 7, 512, 513, 262144][entre(0, 5)] ?? 1;
    for (let i = entre(1, 24); i > 0; i -= 1) {
      const pagina = desde + (i - 1) * salto;
      if (pagina < (ULTIMA + 1) * EN_UNA_LINEA) paginas.add(pagina);
    }
  }
  return [...paginas];
}

/** Sin contar la primera, que Linux no apunta en `VmPTE`. */
export const loQueDiceElArbol = (semilla: number): number => tablasPara(casoDe(semilla)).length - 1;
