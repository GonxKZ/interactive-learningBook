import type { FichaDeMesa } from '../../nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab06/cuando-se-queja',
  titulo: 'Cuándo se queja cada uno',
  resumen:
    'Una función genérica usa algo que no ha pedido. La misma función, en C++ sin restricciones y con conceptos, en Rust, en Java, en TypeScript y en Python, pasa por cuatro momentos: escribirla, compilarla, usarla y ejecutarla. No todos se enteran a la vez, ni señalan la misma línea.',
  representa: [
    'En qué momento se queja cada lenguaje, qué líneas señala y qué escribe el programa si llega al final. Está comprobado en los 192 casos que se pueden preparar aquí.',
    'El primer error de cada caso, copiado de lo que escribieron GCC 15.2, `rustc` 1.98.1, `javac` 21, `tsc` 6.0.3, Node 24 y Python 3.14, y cuántas líneas ocupa todo lo que dijeron.',
    'La diferencia entre tener un método y declarar que se cumple una interfaz o un rasgo.',
  ],
  omite: [
    'El editor avisa mientras escribes, porque va comprobando el código por detrás. Aquí ese aviso cuenta como del momento de compilar.',
    '`tsc` escribe el JavaScript aunque se queje, salvo con la opción `noEmitOnError`. Aquí ni siquiera hace falta: Node ejecuta el `.ts` quitándole los tipos, sin mirarlos.',
    'GCC y `rustc` añaden notas que señalan otras líneas, como la de la llamada o la de la cabecera. Aquí cuenta la del error.',
    'En C++, para devolver un `T` hay que poder moverlo o copiarlo, y ninguna de las versiones lo pide. Con un tipo que no se deje, el error señalaría dentro de la función aunque el concepto pida que se compare y se muestre.',
    'Hay comprobadores de tipos para Python que se ejecutan aparte. El intérprete no mira las anotaciones.',
    'Con un `any` en TypeScript o una conversión en Java se puede esquivar lo que aquí se comprueba, y entonces el fallo aparece al ejecutar.',
    'Una plantilla de C++ también se queja al compilarla si el error no depende de `T`, como un nombre suelto que no existe.',
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§13.8.1, ¶6, y §13.8.3.1, PDF pp. 417 y 420' },
    { recurso: '08-paper-2017-stroustrup-p0557r1-good-concepts', lugar: 'p. 14' },
    { recurso: '08-guide-2026-rust-book-ch10-generics', lugar: '«In Function Definitions»' },
    { recurso: '09-2026-jls27', lugar: '§4.4, Type Variables' },
    { recurso: '08-guide-2026-typescript-handbook-generics', lugar: '«Generic Constraints»' },
    { recurso: '09-2026-python-glossary', lugar: '«duck-typing»' },
  ],
};
