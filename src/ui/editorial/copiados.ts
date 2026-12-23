/**
 * Lo que se copia de una obra: el lugar de una cita, lo que la biblioteca cuenta de un hito. Suele llevar las
 * marcas del libro («§3.9, `-Wall`»), pero también signos que son de la obra: «[K65]», «dirty_*». Si no se
 * puede leer como marcas, se deja tal cual.
 */
import { analizarMarcado, aTextoPlano, escribirMarcado } from '#dominio/texto/marcado.ts';

export const conSusMarcas = (texto: string): string =>
  analizarMarcado(texto).errores.length === 0 ? texto : escribirMarcado([{ clase: 'texto', texto }]);

/** Sin marcas, para lo que solo admite texto: un atributo, un nombre accesible. */
export const sinMarcas = (texto: string): string => aTextoPlano(conSusMarcas(texto), (id) => id);
