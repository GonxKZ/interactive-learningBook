import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab06/una-copia-por-tipo',
  titulo: 'Una copia por tipo',
  resumen:
    'La misma función genérica, `maximo`, compilada en C++, Rust y Java. Se ve qué escribe cada compilador al encontrarse con un tipo nuevo, qué hace con uno repetido y qué queda en el programa.',
  representa: [
    'Las instrucciones, los símbolos y los tamaños son los que escriben GCC 15.2 con `-O2` y `rustc` 1.98.1 con `-O` en Linux de 64 bits. En Rust, `maximo` está en una biblioteca (`--crate-type=lib`); en otra clase de proyecto, la copia de los textos puede medir algo más.',
    'Los archivos de C++ se compilan por separado, y el enlazador se queda con una función de cada símbolo repetido.',
    'El único método de Java, con su descriptor y su bytecode, y lo que javac 21 pone alrededor de cada llamada: las cajas, la comprobación de la clase y la vuelta al número.',
  ],
  omite: [
    'Con las optimizaciones puestas, el compilador puede copiar una función tan corta dentro de quien la llama, y entonces no queda ninguna aparte. Aquí se le ha impedido, para poder contarlas.',
    'Java tiene hechas de antemano las cajas de los enteros de −128 a 127. Una caja usada no siempre es una caja nueva.',
    'La JVM también compila a código de máquina, más tarde y solo lo que se usa mucho, y entonces puede ahorrarse las cajas de estas llamadas. Aquí se ve lo que escribe `javac`.',
    '`rustc` parte el proyecto en trozos para compilarlos a la vez. Si un proyecto usa genéricos de otro, cada uno puede acabar con sus copias.',
    '`rustc` deja una sola función para dos tipos que dan las mismas instrucciones, como `i64` e `isize`. Con los siete de la mesa no ocurre.',
    'Con −0,0 y con lo que no es un número, como el resultado de `0.0 / 0.0`, Java puede elegir el otro argumento: `compareTo` los pone en orden y `<` no.',
    'En C++, `extern template` evita que un archivo escriba copias que ya hace otro, y los módulos cambian el reparto.',
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.9.2, Implicit instantiation' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§5.1.5 y §5.2, Vague Linkage' },
    { recurso: '09-2026-jls27', lugar: '§4.6, Type Erasure, y §5.1.7, Boxing Conversion' },
    { recurso: '08-paper-1998-bracha-odersky-wadler-gj', lugar: 'p. 1' },
  ],
};
