/**
 * Qué decir de una palabra que en este lenguaje no significa nada y en otro sitio sí: la del otro lenguaje, la
 * que un compilador añade por su cuenta o la de la biblioteca sin su `std::`. Para el analizador son nombres
 * como otros cualesquiera, así que sin esto diría que falta un `;`.
 */
import { nombreDeLaBiblioteca } from './biblioteca.ts';
import { esDelOtro } from './lexico.ts';
import type { ErrorDeAnalisis, Lenguaje } from './lexico.ts';

const EN_C: Readonly<Record<string, string>> = {
  class: 'En C se escribe `struct`, y dentro solo hay datos.',
  decltype: 'En C se escribe `typeof`.',
  noexcept: 'En C no hay excepciones, así que no hay nada que prometer.',
  constinit: 'En C, `constexpr` ya obliga a que el valor se conozca al compilar.',
  static_cast: 'En C un molde se escribe con el tipo entre paréntesis: `(int)x`.',
  reinterpret_cast: 'En C un molde se escribe con el tipo entre paréntesis: `(int *)p`.',
};

const EN_CPP: Readonly<Record<string, string>> = {
  _Atomic: 'En C++ se usa `std::atomic<int>`.',
  _Bool: 'En C++ se escribe `bool`.',
  _Alignas: 'En C++ se escribe `alignas`.',
  _Alignof: 'En C++ se escribe `alignof`.',
  _Complex: 'En C++ se usa `std::complex<double>`.',
  _Noreturn: 'En C++ se escribe `[[noreturn]]`.',
  _Static_assert: 'En C++ se escribe `static_assert`.',
  _Thread_local: 'En C++ se escribe `thread_local`.',
  typeof: 'En C++ se escribe `decltype`.',
  typeof_unqual: 'En C++ se escribe `std::remove_cvref_t<decltype(x)>`.',
  _Generic: 'En C++ para eso están las funciones con el mismo nombre y distintos parámetros.',
};

const DE_LOS_COMPILADORES: Readonly<Record<string, string>> = {
  __restrict: 'restrict',
  __restrict__: 'restrict',
  __inline: 'inline',
  __inline__: 'inline',
  __volatile__: 'volatile',
  __const: 'const',
  __typeof__: 'typeof',
  __int128: 'long long',
};

/** Lo que va detrás de los parámetros de una función miembro. En C no hay ninguna. */
const TRAS_LOS_PARAMETROS: ReadonlySet<string> = new Set([
  'const',
  'volatile',
  '&',
  '&&',
  'override',
  'final',
]);

/** ¿Lo que dice el analizador es que él no lo lee? Entonces no se sabe si está mal. */
export const noSeLee = ({ mensaje }: Pick<ErrorDeAnalisis, 'mensaje'>): boolean =>
  /no se analizan? aquí|aquí no se leen/u.test(mensaje);

export function consejoDe(palabra: string, lenguaje: Lenguaje): string | null {
  const deVerdad = DE_LOS_COMPILADORES[palabra];
  if (deVerdad !== undefined)
    return `\`${palabra}\` no está en la norma: lo añaden los compiladores. Lo que sí está es \`${deVerdad}\`${esDelOtro(deVerdad, lenguaje) ? ', y solo en C' : ''}.`;
  if (esDelOtro(palabra, lenguaje)) {
    const [este, otro, consejos] = lenguaje === 'c' ? ['C', 'C++', EN_C] : ['C++', 'C', EN_CPP];
    return `\`${palabra}\` es de ${otro}. ${consejos[palabra] ?? `En ${este} no hay nada que haga lo mismo.`}`;
  }
  if (lenguaje === 'c' && palabra === 'string')
    return 'C no tiene ningún tipo `string`. Un texto se guarda en un array de `char`, como en `char s[] = "hola";`.';
  if (lenguaje === 'cpp' && nombreDeLaBiblioteca(`std::${palabra}`, 'cpp') !== null)
    return `\`${palabra}\` no está declarado. El de la biblioteca se llama \`std::${palabra}\`.`;
  return null;
}

/** Una palabra que se ha leído como un nombre y es del otro lenguaje o de algún compilador. */
export const noEsDeAqui = (palabra: string, lenguaje: Lenguaje): boolean =>
  DE_LOS_COMPILADORES[palabra] !== undefined || esDelOtro(palabra, lenguaje);

/** Lo que hay donde una declaración tenía que terminar, si se sabe por qué está ahí. */
export function loQueSobra(
  anterior: string,
  sobra: string,
  lenguaje: Lenguaje,
  enUnaClase: boolean,
): string | null {
  // `int *restrict p;` en C++: `restrict` se ha leído como el nombre, y lo que sobra es el nombre de verdad.
  if (noEsDeAqui(anterior, lenguaje)) return consejoDe(anterior, lenguaje);
  if (lenguaje === 'c' && sobra === '::')
    return '`::` es de C++. En C no hay clases ni espacios de nombres dentro de los que buscar, ni punteros a miembro.';
  if (lenguaje === 'c' && anterior === ')') {
    if (TRAS_LOS_PARAMETROS.has(sobra))
      return `\`${sobra}\` detrás de los parámetros es de C++. Habla del objeto sobre el que se llama a la función, y en C una función no es de ningún objeto.`;
    if (sobra === '->')
      return 'El retorno final (`->`) es de C++. En C el tipo que devuelve una función va siempre delante.';
    return consejoDe(sobra, lenguaje);
  }
  if (sobra === ':' && !enUnaClase)
    return 'Los campos de bits, como `int a : 3;`, solo van dentro de una estructura o de una unión.';
  return null;
}
