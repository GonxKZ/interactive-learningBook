/** Cómo se nombran las casillas y las cuentas dentro de una frase. */
export const cuantos = (cuenta: number, uno: string, varios: string): string =>
  `${cuenta} ${cuenta === 1 ? uno : varios}`;
export const fotogramas = (cuenta: number): string => cuantos(cuenta, 'fotograma', 'fotogramas');
export const casillas = (cuenta: number): string => cuantos(cuenta, 'casilla', 'casillas');

/** «1 065 353 216», con espacios finos que no se parten. */
export const conEspacios = (numero: number): string =>
  String(numero).replaceAll(/\B(?=(\d{3})+$)/g, '\u202f');

/** «la 1», «la 1 y la 4», «la 1, la 4 y la 6». */
export function lasCasillas(cuales: readonly number[]): string {
  const nombres = cuales.map((cual) => `la ${cual}`);
  const ultima = nombres.pop() ?? 'ninguna';
  return nombres.length === 0 ? ultima : `${nombres.join(', ')} y ${ultima}`;
}

/** Lo que dice un número de la lista: una casilla, que ya no hay más, o algo que no es ninguna. */
export function aQuienSenala(numero: number, caben: number): string {
  if (numero < caben) return `la ${numero}`;
  return numero === caben ? 'ninguna más' : `la ${conEspacios(numero)}, que no existe`;
}
