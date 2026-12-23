/** El ancho de la línea de tiempo en el papel más estrecho y lo que ocupa un número del eje, en píxeles. */
const PAPEL = 150;
const NUMERO = 28;

/** Cada cuánto hay un número en el eje impreso, donde el tiempo se encoge hasta que cabe entero. */
export const saltoEnPapel = (ventana: number): number =>
  [5, 10, 20, 50, 100, 200].find((salto) => (salto * PAPEL) / ventana >= NUMERO) ?? 500;
