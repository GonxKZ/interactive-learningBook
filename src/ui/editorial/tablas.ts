/**
 * Lo que Markdown no sabe escribir en una tabla. La primera celda de cada fila del cuerpo dice de qué es la
 * fila: pasa a ser su cabecera, y así un lector de pantalla nombra la fila al recorrer sus columnas. Una
 * cabecera vacía, como la esquina de una tabla de doble entrada, no es la cabecera de nada: pasa a ser una
 * celda.
 */
const VACIA = /^\s*$/u;

export function rotularTabla(html: string): string {
  return html
    .replace(/<thead\b[^>]*>[\s\S]*?<\/thead>/giu, (cabeza) =>
      cabeza.replace(/<th\b([^>]*)>(\s*)<\/th>/giu, '<td$1>$2</td>'),
    )
    .replace(/<tbody\b[^>]*>[\s\S]*?<\/tbody>/giu, (cuerpo) =>
      cuerpo.replace(
        /(<tr\b[^>]*>\s*)<td\b([^>]*)>([\s\S]*?)<\/td>/giu,
        (celda: string, fila: string, atributos: string, dentro: string) =>
          VACIA.test(dentro) ? celda : `${fila}<th scope="row"${atributos}>${dentro}</th>`,
      ),
    );
}
