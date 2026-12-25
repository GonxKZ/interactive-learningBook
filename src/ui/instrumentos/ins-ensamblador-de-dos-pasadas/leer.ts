/** Lo que se escribe en el recuadro del programa. Si una línea no es de esta máquina, ya lo dirá el ensamblador. */
import { CELDAS } from '#dominio/instrumentos/ins-cpu-minima/maquina.ts';

/** Las letras de la línea más larga que se admite. Con más no cabría la hoja en un teléfono. */
const LARGO = 24;

export function leerPrograma(
  texto: string,
): { readonly lineas: readonly string[] } | { readonly error: string } {
  const lineas = texto
    .trimEnd()
    .split('\n')
    .map((linea) => linea.replaceAll(/[`\\]/gu, '').trim());
  if (lineas.every((linea) => linea === '')) return { error: 'Escribe al menos una línea.' };
  if (lineas.length > CELDAS)
    return { error: `En la memoria caben ${CELDAS} líneas, y aquí hay ${lineas.length}.` };
  const larga = lineas.findIndex((linea) => Array.from(linea).length > LARGO);
  return larga === -1 ? { lineas } : { error: `La línea ${larga} pasa de ${LARGO} letras.` };
}
