/** Las letras del muro: cuánto ocupa un nombre en su piedra, de qué tamaño se escribe y qué se dice al quitarla. */

/** Ancho medio de una letra, en partes de su cuerpo. Algo de más: mejor que sobre a que se salga. */
const LETRA = 0.54;
const MENOR = 12;
const AIRE = 15;
/** Por debajo de esto no se acierta con el dedo. */
const MINIMO = 46;

/** Letras del renglón más largo, si se parte en dos por donde mejor queda. */
function renglon(nombre: string): number {
  const palabras = nombre.split(' ');
  const largo = (trozo: readonly string[]): number => trozo.join(' ').length;
  return Math.min(...palabras.map((_, i) => Math.max(largo(palabras.slice(0, i)), largo(palabras.slice(i)))));
}

export const medirNombre = (nombre: string): number =>
  Math.max(MINIMO, renglon(nombre) * LETRA * MENOR + AIRE);

/** La que quepa: si la piedra es ancha, más grande. Con dos renglones, el alto no da para tanto. */
export function letraDe(nombre: string, ancho: number): number {
  const cuerpo = (letras: number, tope: number): number => Math.min(tope, (ancho - AIRE) / (letras * LETRA));
  const mejor = Math.max(cuerpo(nombre.length, 19), nombre.includes(' ') ? cuerpo(renglon(nombre), 15.5) : 0);
  return Math.floor(10 * Math.max(MENOR, mejor)) / 10;
}

export function alQuitar(nombre: string, cuantas: number, total: number): string {
  if (cuantas === 0) return `Ninguna otra palabra del libro descansa en «${nombre}».`;
  const otras = cuantas === 1 ? 'no se entiende otra' : `no se entienden otras ${cuantas}`;
  return `Sin «${nombre}» ${otras} de las ${total} palabras del libro.`;
}
