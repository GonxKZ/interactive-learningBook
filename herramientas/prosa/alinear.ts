/**
 * Lo que ve el lector no siempre está escrito igual en el archivo: un escape (`\*`), la sangría de una
 * línea de continuación o una entidad (`&lt;`) ocupan sitio y no se ven. Para que cada aviso apunte al
 * carácter exacto, el texto visible se coloca sobre el escrito buscando cada carácter un poco más
 * adelante, y se parte en tramos seguidos.
 */

export interface TramoVisible {
  readonly texto: string;
  /** Posición en el archivo del primer carácter. */
  readonly inicio: number;
}

/** Hasta dónde se busca un carácter antes de darlo por transformado. */
const VENTANA = 32;

export function alinear(visible: string, fuente: string, desde: number): TramoVisible[] {
  const tramos: { texto: string; inicio: number }[] = [];
  let siguiente = desde;
  for (const caracter of visible) {
    const encontrado = fuente.slice(siguiente, siguiente + VENTANA).indexOf(caracter);
    const posicion = encontrado === -1 ? siguiente : siguiente + encontrado;
    const ultimo = tramos.at(-1);
    if (ultimo !== undefined && ultimo.inicio + ultimo.texto.length === posicion) ultimo.texto += caracter;
    else tramos.push({ texto: caracter, inicio: posicion });
    siguiente = posicion + caracter.length;
  }
  return tramos;
}
