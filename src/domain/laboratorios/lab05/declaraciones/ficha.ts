import type { FichaDeMesa } from '#dominio/laboratorios/nucleo/motor.ts';

export const ficha: FichaDeMesa = {
  id: 'lab05/declaraciones',
  titulo: 'Declaraciones, pieza a pieza',
  resumen:
    'Un analizador de descenso recursivo lee declaraciones de C23 y C++23, construye su árbol y las cuenta en español. También hace el camino contrario, de la frase al código.',
  representa: [
    'La gramática de los declaradores de C++23 y de C23: punteros, referencias, arrays, funciones con sus calificadores, punteros a miembro, paréntesis, tipos sin nombre, retorno final, alias, `auto`, plantillas, paquetes y el parámetro `this`.',
    'La decisión que toma el compilador según lo que nombre cada identificador: `T * x;` declara si `T` es un tipo y multiplica si es una variable.',
    'El tipo que resulta, con los alias deshechos, las referencias colapsadas y los parámetros ajustados. Coincide con el de Clang 21 y GCC 15 en las decenas de miles de declaraciones al azar con las que se compara.',
    'Lo que la norma prohíbe, con el párrafo en el que está escrito: arrays de referencias, funciones que devuelven arrays, variables de tipo `void`.',
    'El tamaño de cada tipo en x86-64 con Linux.',
    'Las dos recetas que se enseñan para leer declaraciones, aplicadas al pie de la letra.',
  ],
  omite: [
    'El preprocesador. Una macro puede cambiar todo lo que se lee, y el compilador la sustituye antes de empezar.',
    'El tipo que se deduce para `auto` y para `decltype` de una expresión larga: la frase dice que se deduce, y no cuál es.',
    'Los cuerpos de las funciones y de las lambdas, `new`, `delete` y las especializaciones de plantillas: el analizador se los salta o avisa de que no los lee.',
    'Las funciones de conversión, los espacios de nombres, los enlaces estructurados y `static_assert`: el analizador avisa de que no los lee.',
    'Varias cosas que un compilador sí comprueba: que un nombre no esté ya usado, que los de una cuenta existan (podrían ser macros), que cada palabra como `static`, `virtual` o `register` esté donde puede estar, que el valor inicial quepa o que un miembro sea privado.',
    'Las clases que se definen aquí no tienen tamaño: calcularlo es cosa del laboratorio 4.',
    'Lo que un compilador deja pasar y la norma prohíbe: esta mesa lo rechaza. GCC 15 acepta `int (*p)(int) const;`, `void x;` en C y, en C++, un campo de bits sin nombre con `const`. Clang 21 deja dar valor en C a una estructura que lleva dentro un array de otras con un miembro `const`.',
  ],
  matices: [
    {
      id: 'forma-parte',
      verbo: 'alimenta',
      directa: 'forma parte de',
      inversa: 'se escribe con',
      queSignifica: 'El símbolo o la pieza es uno de los que componen esa otra.',
    },
    {
      id: 'dice',
      verbo: 'describe',
      directa: 'traduce',
      inversa: 'se dice con',
      queSignifica: 'Unas palabras en español que salen de un nodo del árbol.',
    },
    {
      id: 'senala',
      verbo: 'describe',
      directa: 'señala',
      inversa: 'está señalado por',
      queSignifica: 'El símbolo en el que algo deja de encajar.',
    },
  ],
  fuentes: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '[dcl.decl] y [dcl.meaning], pp. 202 a 214 del PDF' },
    {
      recurso: '04-especificacion-2024-wg14-c23-n3220',
      lugar: '§6.7, «Declarations», y §6.7.7, «Declarators»',
    },
    { recurso: 'system-v-2025-amd64-psabi', lugar: 'figura 3.1, «Scalar Types»' },
    { recurso: '06-2026-itanium-cxx-abi', lugar: '§2.3, «Member Pointers»' },
  ],
};
