/**
 * Nombres que el analizador conoce sin que nadie los declare, como si el programa incluyera las cabeceras
 * de la biblioteca estándar: `std::string`, `std::vector`, `size_t`, `std::integral`.
 *
 * Solo hace falta saber qué es cada uno. Para leer `std::vector<int> v;` basta saber que `std::vector` es
 * una plantilla de clase; para leer `T * x;`, saber si `T` es un tipo o una variable. Los tipos que son
 * sinónimos de un tipo fundamental, como `size_t`, dicen de cuál en x86-64 con Linux, que es donde se
 * contrasta el laboratorio.
 */
import type { Lenguaje } from './lexico.ts';

export type ClaseDeNombre = 'tipo' | 'plantilla' | 'concepto' | 'valor' | 'plantilla-de-valor' | 'espacio';

/** Sinónimos de tipos fundamentales en el ABI de System V para x86-64 (LP64). */
export const SINONIMOS_DE_LA_BIBLIOTECA: Readonly<Record<string, string>> = {
  size_t: 'unsigned long',
  'std::size_t': 'unsigned long',
  ptrdiff_t: 'long',
  'std::ptrdiff_t': 'long',
  intptr_t: 'long',
  uintptr_t: 'unsigned long',
  int8_t: 'signed char',
  int16_t: 'short',
  int32_t: 'int',
  int64_t: 'long',
  uint8_t: 'unsigned char',
  uint16_t: 'unsigned short',
  uint32_t: 'unsigned int',
  uint64_t: 'unsigned long',
  'std::int8_t': 'signed char',
  'std::int16_t': 'short',
  'std::int32_t': 'int',
  'std::int64_t': 'long',
  'std::uint8_t': 'unsigned char',
  'std::uint16_t': 'unsigned short',
  'std::uint32_t': 'unsigned int',
  'std::uint64_t': 'unsigned long',
};

const TIPOS_DE_CPP = [
  'std::string',
  'std::string_view',
  'std::nullptr_t',
  'std::byte',
  'std::FILE',
  'std::mutex',
  'std::thread',
];

const PLANTILLAS_DE_CPP = [
  'std::vector',
  'std::array',
  'std::map',
  'std::unordered_map',
  'std::set',
  'std::unique_ptr',
  'std::shared_ptr',
  'std::weak_ptr',
  'std::function',
  'std::pair',
  'std::tuple',
  'std::optional',
  'std::variant',
  'std::span',
  'std::initializer_list',
  'std::reference_wrapper',
  'std::atomic',
  'std::basic_string',
];

const CONCEPTOS_DE_CPP = [
  'std::integral',
  'std::signed_integral',
  'std::unsigned_integral',
  'std::floating_point',
  'std::same_as',
  'std::convertible_to',
  'std::derived_from',
  'std::invocable',
  'std::regular',
  'std::copyable',
  'std::movable',
  'std::totally_ordered',
  'std::equality_comparable',
  'std::default_initializable',
];

/** Las que cambian un tipo por otro. Cada una se escribe de dos maneras: `std::decay_t<T>` y `typename std::decay<T>::type`. */
const TRANSFORMACIONES_DE_CPP = [
  'remove_reference',
  'remove_const',
  'remove_volatile',
  'remove_cv',
  'remove_cvref',
  'remove_pointer',
  'remove_extent',
  'add_const',
  'add_lvalue_reference',
  'add_rvalue_reference',
  'add_pointer',
  'decay',
  'type_identity',
].flatMap((nombre) => [`std::${nombre}`, `std::${nombre}_t`]);

const VALORES_DE_CPP = ['std::cout', 'std::endl'];

/** Lo que puede llevar argumentos entre `<` y `>` y es un valor o una función: `std::forward<T>`. */
const PLANTILLAS_DE_VALOR_DE_CPP = [
  'std::move',
  'std::forward',
  'std::swap',
  'std::declval',
  'std::as_const',
  'std::max',
  'std::min',
  'std::get',
  'std::make_unique',
  'std::make_shared',
  'std::is_same_v',
  'std::is_integral_v',
  'std::is_floating_point_v',
  'std::is_arithmetic_v',
  'std::is_const_v',
  'std::is_reference_v',
  'std::is_lvalue_reference_v',
  'std::is_rvalue_reference_v',
  'std::is_pointer_v',
  'std::is_array_v',
  'std::is_function_v',
  'std::is_void_v',
  'std::is_enum_v',
  'std::is_class_v',
  'std::is_member_pointer_v',
];

const VALORES_DE_C = ['printf', 'malloc', 'free', 'strlen', 'memcpy', 'NULL'];

function tabla(lenguaje: Lenguaje): ReadonlyMap<string, ClaseDeNombre> {
  const comunes: [string, ClaseDeNombre][] = [
    ...Object.keys(SINONIMOS_DE_LA_BIBLIOTECA)
      .filter((nombre) => lenguaje === 'cpp' || !nombre.startsWith('std::'))
      .map((nombre): [string, ClaseDeNombre] => [nombre, 'tipo']),
    ['FILE', 'tipo'],
    ...VALORES_DE_C.map((nombre): [string, ClaseDeNombre] => [nombre, 'valor']),
  ];
  if (lenguaje === 'c') return new Map(comunes);
  return new Map([
    ...comunes,
    ['std', 'espacio'],
    ...TIPOS_DE_CPP.map((nombre): [string, ClaseDeNombre] => [nombre, 'tipo']),
    ...PLANTILLAS_DE_CPP.map((nombre): [string, ClaseDeNombre] => [nombre, 'plantilla']),
    ...TRANSFORMACIONES_DE_CPP.map((nombre): [string, ClaseDeNombre] => [nombre, 'plantilla']),
    ...CONCEPTOS_DE_CPP.map((nombre): [string, ClaseDeNombre] => [nombre, 'concepto']),
    ...VALORES_DE_CPP.map((nombre): [string, ClaseDeNombre] => [nombre, 'valor']),
    ...PLANTILLAS_DE_VALOR_DE_CPP.map((nombre): [string, ClaseDeNombre] => [nombre, 'plantilla-de-valor']),
  ]);
}

const TABLAS: Readonly<Record<Lenguaje, ReadonlyMap<string, ClaseDeNombre>>> = {
  c: tabla('c'),
  cpp: tabla('cpp'),
};

/** Qué es un nombre de la biblioteca, o `null` si no es suyo. */
export function nombreDeLaBiblioteca(nombre: string, lenguaje: Lenguaje): ClaseDeNombre | null {
  return TABLAS[lenguaje].get(nombre) ?? null;
}
