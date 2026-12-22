import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab05/categorias',
  titulo: 'Qué es cada expresión, y qué le pasa al objeto',
  resumen:
    'Clasifica expresiones de C++ trozo a trozo, prueba qué referencias se le ligan y ejecuta programas pequeños en los que cada objeto cuenta cuándo nace, de quién se copia, a quién vacía y cuándo muere.',
  representa: [
    'La categoría y el tipo de cada expresión en C++23, con el párrafo de la norma que lo decide: nombres, literales, operadores, accesos a miembros, campos de bits, moldes, llamadas, constructores y operadores definidos por una clase.',
    'Las copias, los movimientos y las asignaciones que pone el compilador en cada clase, y las que borra. Coincide con GCC y Clang en miles de clases al azar.',
    'Qué referencia se liga a qué, y cuál de varias versiones de una función elige una llamada. Al compararlas se sigue el texto de C++26, que aclaró casos que el de C++23 dejaba a medias y que GCC y Clang ya resuelven así.',
    'Lo que dan `decltype(e)` y `decltype((e))`. Coincide con GCC 15 y Clang 21 en las expresiones al azar con las que se compara.',
    'Cuándo nace y muere cada objeto, también los temporales y los parámetros, con C++23 y con C++14, y con el compilador ahorrándose copias o sin hacerlo. Coincide, suceso a suceso, con los programas compilados.',
    'El temporal que vive más porque una referencia se liga a él, y el que muere aunque una referencia siga llevando a él.',
  ],
  omite: [
    'Las plantillas que hay que deducir: `std::move`, `std::forward` y `std::as_const` se conocen de antemano, y las demás se rechazan con un aviso. La deducción tiene su propia mesa.',
    'La herencia y las conversiones que define una clase con `operator`. Si una expresión depende de ellas, la mesa lo dice y no la juzga.',
    'Los compiladores no siempre siguen la norma. `const int& k = static_cast<T&&>(crear()).n;` alarga la vida del temporal, y eso hacen la mesa y Clang; GCC 15 lo destruye antes. Donde no hay una respuesta clara, la mesa se para y lo cuenta.',
    'Los programas usan siempre la misma clase `T` y las mismas funciones, y no tienen condiciones, bucles ni excepciones.',
    'Cuándo muere un parámetro lo decide cada compilador. Aquí se sigue lo que hacen GCC y Clang en Linux.',
    'Qué pasa después de usar un objeto muerto. La norma no lo dice, y la historia se corta ahí.',
  ],
  matices: [
    {
      id: 'clasifica',
      verbo: 'describe',
      directa: 'clasifica a',
      inversa: 'está en la casilla de los',
      queSignifica: 'Las dos respuestas de la expresión son las de esa casilla.',
    },
    {
      id: 'vacia',
      verbo: 'copia',
      directa: 'vació a',
      inversa: 'fue vaciado por',
      ingles: 'move-constructed from',
      queSignifica: 'Se quedó con lo que el otro tenía dentro, y el otro sigue existiendo sin ello.',
    },
  ],
  fuentes: [
    {
      recurso: '07-spec-2023-wg21-cpp23-n4950',
      lugar: '[basic.lval], [expr], [dcl.init.ref], [class.temporary] y [class.copy.elision]',
    },
    {
      recurso: '07-spec-2026-wg21-cpp26-n5050',
      lugar: '[over.ics.ref], [over.ics.rank] y [expr.cond]',
    },
  ],
};
