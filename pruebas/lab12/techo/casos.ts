/** Los casos de `techo.cu`: todos los programas que se pueden poner en la mesa `techo`, sin dejar ninguno. */
import { REGION, TODOS, claveDe } from '#dominio/laboratorios/lab12/techo/programa.ts';
import type { Programa } from '#dominio/laboratorios/lab12/techo/programa.ts';

/** La línea con la que se pide un programa a `techo.cu`. */
export function linea(programa: Programa, id: string): string {
  const { nombre, precision, operacion, cuentas, sitio, tesela, orden } = programa;
  switch (nombre) {
    case 'cuentas':
      return [id, nombre, precision, operacion, cuentas, REGION[sitio]].join(' ');
    case 'matriz-matriz':
      return [id, nombre, tesela, orden].join(' ');
    case 'copia':
    case 'escalar':
    case 'matriz-vector':
      return `${id} ${nombre}`;
  }
}

/** Lo que se le da de una vez a la GPU: así se suelta el cerrojo entre una tanda y la siguiente. */
export const TANDA = 24;

export const CASOS = TODOS.map((programa, i) => ({
  clave: claveDe(programa),
  programa,
  linea: linea(programa, String(i)),
}));
