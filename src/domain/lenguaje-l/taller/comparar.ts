/** Qué ha cambiado en cada etapa al tocar el programa: es lo que responde a «¿quién se entera?». */
import type { NombreDeHoja } from './nombres-de-hojas.ts';
import type { ProgramaEnHojas, Renglon } from './hojas.ts';

export interface Cambio {
  /** Las líneas que antes no estaban, por su identificador. */
  readonly nuevas: ReadonlySet<string>;
  /** Cuántas de las que había ya no están. */
  readonly quitadas: number;
}
export const SIN_CAMBIOS: Cambio = { nuevas: new Set(), quitadas: 0 };

/**
 * Lo que cuenta de una línea al compararla. Los registros, los bloques, las funciones y los bytes se numeran según van
 * saliendo, así que con una instrucción más cambian los de todas las que vienen detrás. Esos números no cuentan. Los
 * demás, sí: la columna en la que un programa avisa de un error es de los que interesan.
 */
const LO_QUE_DICE: Readonly<Record<NombreDeHoja, (renglon: Renglon) => string>> = {
  fichas: ({ texto }) => texto,
  // Con otro tipo, el nodo es otro aunque se escriba igual. Que esté más hondo da lo mismo.
  arbol: ({ texto, margen }) => `${texto.trim()} ${margen}`,
  pila: ({ texto }) => texto.replace(/\ba \d+$/u, 'a'),
  llvm: ({ texto }) => texto.replaceAll(/%\d+/gu, '%').replaceAll(/(%[a-z]+)\.\d+\./gu, '$1.'),
  intermedio: ({ texto }) =>
    texto
      .replaceAll(/%\d+/gu, '%')
      .replaceAll(/\b(llama|clausura)\[\d+/gu, '$1[')
      .replaceAll(/\b([a-z]+)\.\d+/gu, '$1'),
  procesador: ({ texto }) => texto.replaceAll(/\.L\d+_(?:\d+\b)?/gu, '.L'),
  navegador: ({ texto }) => texto.trim(),
};

/** Qué lugares de la segunda lista no salen de la primera, y cuántos de la primera se han perdido. */
export function diferencias(
  antes: readonly string[],
  ahora: readonly string[],
): { readonly nuevas: readonly number[]; readonly quitadas: number } {
  let principio = 0;
  while (principio < Math.min(antes.length, ahora.length) && antes[principio] === ahora[principio])
    principio += 1;
  let final = 0;
  while (
    final < Math.min(antes.length, ahora.length) - principio &&
    antes[antes.length - 1 - final] === ahora[ahora.length - 1 - final]
  )
    final += 1;
  const vieja = antes.slice(principio, antes.length - final);
  const nueva = ahora.slice(principio, ahora.length - final);

  // `comunes[i][j]`: cuántas líneas, como mucho, comparten en el mismo orden lo que queda de una y de otra.
  const ancho = nueva.length + 1;
  const comunes = new Uint32Array((vieja.length + 1) * ancho);
  const en = (i: number, j: number): number => comunes[i * ancho + j] ?? 0;
  for (let i = vieja.length - 1; i >= 0; i -= 1)
    for (let j = nueva.length - 1; j >= 0; j -= 1)
      comunes[i * ancho + j] =
        vieja[i] === nueva[j] ? en(i + 1, j + 1) + 1 : Math.max(en(i + 1, j), en(i, j + 1));

  const nuevas: number[] = [];
  let i = 0;
  for (let j = 0; j < nueva.length; j += 1) {
    while (i < vieja.length && vieja[i] !== nueva[j] && en(i + 1, j) === en(i, j)) i += 1;
    if (i < vieja.length && vieja[i] === nueva[j]) i += 1;
    else nuevas.push(principio + j);
  }
  return { nuevas, quitadas: vieja.length - en(0, 0) };
}

/** Lo que ha cambiado en una etapa entera, de un programa a otro. */
export function comparar(antes: ProgramaEnHojas, ahora: ProgramaEnHojas, cual: NombreDeHoja): Cambio {
  const lineas = (programa: ProgramaEnHojas): readonly Renglon[] =>
    programa.hoja(cual).flatMap(({ renglones }) => renglones);
  const dice = LO_QUE_DICE[cual];
  const despues = lineas(ahora);
  const { nuevas, quitadas } = diferencias(lineas(antes).map(dice), despues.map(dice));
  return { nuevas: new Set(nuevas.map((lugar) => despues[lugar]?.id ?? '')), quitadas };
}
