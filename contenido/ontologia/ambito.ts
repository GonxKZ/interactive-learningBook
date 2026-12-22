import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ambito',
  nombre: 'ámbito',
  ingles: 'scope',
  variantes: ['scope'],
  necesidad:
    'Dos funciones escritas por personas distintas pueden llamar `i` a su contador sin estorbarse. Para que eso funcione hay que poder decir, de cada declaración, en qué parte del programa manda.',
  definicion:
    'Parte del texto de un programa en la que un [[nombre]] se puede usar para designar lo que su declaración le asignó. Es una propiedad del código escrito, no de la ejecución.',
  frontera:
    'La regla de «desde la declaración hasta el final del bloque» tiene excepciones. En C, una etiqueta de `goto` vale en toda la función. En Python, asignar un nombre en cualquier punto de una función lo vuelve local en toda ella, también en las líneas anteriores a la asignación. Y con ámbito dinámico, como el del primer Lisp, a qué se refiere un nombre depende de qué funciones se estén ejecutando.',
  falsosAmigos: [
    {
      palabra: 'alcance',
      idioma: 'es',
      aclaracion:
        'Hay quien traduce así *scope*. Aquí se dice ámbito, porque de *alcanzar* sale otra idea del libro: un objeto es alcanzable si el programa todavía puede llegar a él siguiendo referencias, que es lo que comprueba un recolector de basura.',
    },
    {
      palabra: 'out of scope',
      idioma: 'en',
      aclaracion:
        'En C++ y en Rust, «salir de ámbito» suele significar dos cosas a la vez: el nombre deja de verse y el objeto se destruye. Solo coinciden en las variables locales; un `static` declarado dentro de una función sale de ámbito al cerrar la función y sigue vivo.',
    },
    {
      palabra: 'thread scope',
      idioma: 'en',
      aclaracion:
        'En la documentación de CUDA, el *scope* de una memoria dice qué hilos la comparten: la memoria compartida es de bloque y la global, de toda la rejilla. No tiene que ver con dónde se ve un nombre.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Hay cuatro clases: de bloque, de archivo, de función (solo para las etiquetas de `goto`) y de prototipo de función, que acaba al cerrar la lista de parámetros de una declaración.',
    },
    cpp: {
      como: 'Se anidan unos dentro de otros: el global y los de cada espacio de nombres, clase, enumeración, bloque, lambda y lista de parámetros de una función o de una plantilla. Una declaración de dentro oculta a la de fuera con el mismo nombre desde el punto en que aparece.',
    },
    java: {
      como: 'El de una variable local va desde su declaración hasta el final del bloque. Java no deja declarar otra variable local con el mismo nombre mientras la primera está en ámbito, así que una local no puede ocultar a otra.',
      codigo: 'int x = 1;\n{\n    int x = 2;   // error de compilación: x ya está en ámbito\n}',
    },
    python: {
      como: 'Un `if` o un `for` no crean ámbito: lo que se asigna dentro pertenece a la función o al módulo que los contiene. Un nombre asignado dentro de una función es local en toda ella, salvo que se declare `global` o `nonlocal`.',
      codigo: 'x = 1\ndef f():\n    print(x)   # UnboundLocalError: x es local en toda f\n    x = 2',
    },
    rust: {
      como: 'Léxico y por bloques, como en C. Un `let` con un nombre ya usado declara una variable nueva que oculta a la anterior, incluso dentro del mismo bloque.',
      codigo: 'let x = 5;\nlet x = x + 1;   // otra x, que oculta a la primera',
    },
    cuda: {
      como: 'El de C++. Los calificadores propios de CUDA, como `__shared__`, indican en qué memoria se guarda una variable; dónde se ve su nombre lo siguen decidiendo las reglas de C++.',
    },
  },
  vecinos: [
    {
      termino: 'nombre',
      vinculo: 'presupone',
      explicacion:
        'El ámbito es siempre el de un nombre: el trozo de código en el que ese nombre designa lo que su declaración le asignó.',
    },
    {
      termino: 'vida-util',
      vinculo: 'se-distingue-de',
      explicacion:
        'El ámbito es un trozo del texto y la vida útil, un trozo de la ejecución. Una variable `static` declarada dentro de una función solo se nombra allí, pero vive mientras dura el programa.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.1, párr. 2 a 4' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.4.1' },
    { recurso: '05-1979-mccarthy-hopl1-history-of-lisp', lugar: '«Free variables»' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3, tabla 1' },
  ],
});
