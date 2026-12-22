/** Maneras de decir las cosas que comparten las mesas del laboratorio. */

export const contar = (cuantos: number, uno: string, varios: string): string =>
  `${cuantos} ${cuantos === 1 ? uno : varios}`;

export const enCeldas = (cuantas: number): string => contar(cuantas, 'celda', 'celdas');
export const enObjetos = (cuantos: number): string => contar(cuantos, 'objeto', 'objetos');

export const codigo = (texto: string): string => `\`${texto}\``;

/** «a», «a y b», «a, b y c». Delante de `y` y de `izq` se escribe «e». */
export function juntar(cosas: readonly string[], conjuncion: 'y' | 'o' = 'y'): string {
  const ultima = cosas.at(-1) ?? '';
  const enlace = conjuncion === 'o' ? 'o' : /^`(?:y\d*|i(?![aeou]).*)`$/u.test(ultima) ? 'e' : 'y';
  return cosas.length < 2 ? ultima : `${cosas.slice(0, -1).join(', ')} ${enlace} ${ultima}`;
}

/** «`a`», «`a` y `b`», «`a`, `b` y `c`». */
export const enumerar = (nombres: readonly string[]): string =>
  nombres.length === 0 ? 'ninguno' : juntar(nombres.map(codigo));

export const enMayuscula = (frase: string): string => `${frase.slice(0, 1).toUpperCase()}${frase.slice(1)}`;
