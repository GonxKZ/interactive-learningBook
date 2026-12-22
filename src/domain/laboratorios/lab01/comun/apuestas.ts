/**
 * La respuesta de una apuesta, sin escribirla a mano: cada opción lleva la condición que la haría cierta
 * y se devuelve el índice de la que se cumple.
 *
 * Si no se cumple ninguna, o se cumplen varias, devuelve −1, que no es ninguna opción: el arnés detiene la
 * construcción. Es lo que tiene que pasar si alguien cambia el motor y la pregunta deja de tener sentido.
 */
export function laQueSeCumple(...condiciones: readonly boolean[]): number {
  const primera = condiciones.indexOf(true);
  return condiciones.includes(true, primera + 1) ? -1 : primera;
}
