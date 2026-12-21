/**
 * Defectos que se dan por buenos y no se pueden declarar en el propio elemento.
 *
 * Lo normal es declararlos en el HTML del componente, que es donde se ven y viajan con él:
 *
 *     <g data-auditoria="permite-cruce: la flecha atraviesa el rótulo para unirlo a su pieza">
 *
 * Aquí va lo que no tiene elemento (un mensaje de consola, una petición) o lo que genera algo que no
 * es nuestro. Cada entrada dice en qué página, a qué elemento o mensaje, qué defecto y por qué, con al
 * menos tres palabras. Con `pnpm visual --completo`, una entrada que ya no perdona nada es un error.
 */
import type { ExcepcionDeArchivo } from './nucleo/excepciones.ts';

export const EXCEPCIONES: readonly ExcepcionDeArchivo[] = [];
