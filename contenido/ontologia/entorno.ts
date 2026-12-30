import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'entorno',
  nombre: 'entorno',
  ingles: 'environment',
  variantes: ['entornos'],
  necesidad:
    'En el árbol de un programa, `n + 1` es siempre el mismo nodo, y lo que vale depende de qué `n` se vea en ese punto. Quien lo evalúa necesita saberlo, y en el nodo no está escrito.',
  definicion:
    'Lo que dice, en un punto de la ejecución, a qué se refiere cada [[nombre]] que se puede usar allí. En L lleva cada nombre a una celda, que es donde está el valor.',
  frontera:
    'Dice a qué se refieren los nombres y no cuánto valen. Dar otro valor a una variable cambia lo que hay en su celda y deja el entorno como estaba. Lo que cambia de entorno es declarar un nombre, entrar en una función o salir de un bloque. En un programa compilado no queda ningún entorno que consultar: el compilador ya ha cambiado cada nombre por un registro o por una posición de la pila.',
  falsosAmigos: [
    {
      palabra: 'variables de entorno',
      idioma: 'es',
      aclaracion:
        'Son las parejas de texto, como `PATH`, que un proceso le pasa a otro al crearlo. No tienen que ver con las variables del programa.',
    },
    {
      palabra: 'entorno de ejecución',
      idioma: 'es',
      aclaracion:
        'Así se traduce a veces *runtime*, el código que acompaña a un programa mientras corre. Un entorno en este sentido es una estructura de datos con nombres.',
    },
    {
      palabra: 'entorno de desarrollo',
      idioma: 'es',
      aclaracion: 'Es el programa en el que escribes código, con su editor y su depurador.',
    },
  ],
  lenguajes: {
    c: {
      noExiste:
        'La norma habla de ámbitos y de enlaces. El compilador resuelve los nombres y en el programa no queda nada que los relacione con sus objetos.',
    },
    cpp: {
      como: 'Una lambda lleva dentro los objetos que captura, y con ellos una parte del entorno. Hay que decir cuáles y si van copiados o por referencia.',
      codigo: 'int n = 0;\nauto suma = [&n] { n = n + 1; };',
    },
    java: {
      como: 'Las variables locales que usa una lambda se copian al crearla, y por eso el lenguaje exige que no cambien.',
      codigo: 'int n = 3;\nIntSupplier f = () -> n + 1;   // n no puede cambiar en ningún sitio',
    },
    python: {
      como: 'Los nombres de un módulo están en un diccionario que se puede mirar con `globals()`. Una función guarda en `__closure__` las celdas de las variables de fuera que usa.',
      codigo:
        'def contador():\n    n = 0\n    def suma():\n        nonlocal n\n        n += 1\n        return n\n    return suma\ncontador().__closure__   # una tupla con una celda',
    },
    rust: {
      como: 'Una clausura es un valor con un campo por variable capturada. El compilador decide si guarda una referencia o la variable misma según lo que haga el cuerpo, y con `move` se la queda.',
      codigo: 'let mut n = 0;\nlet mut suma = || n += 1;',
    },
    cuda: { noExiste: 'Es el caso de C++. No añade nada suyo para relacionar nombres con objetos.' },
  },
  vecinos: [
    {
      termino: 'ambito',
      vinculo: 'se-distingue-de',
      explicacion:
        'El ámbito de un nombre son las líneas en las que se puede usar, y se ve leyendo el programa. El entorno existe mientras se ejecuta, y hay uno distinto en cada llamada a la misma función.',
    },
    {
      termino: 'almacen',
      vinculo: 'se-distingue-de',
      explicacion: 'El entorno lleva de un nombre a una celda. El almacén, de una celda a su valor.',
    },
  ],
  citas: [
    { recurso: '06-1996-abelson-sussman-sicp-2ed', lugar: '§4.1, pág. 492 y 493' },
    {
      recurso: '06-2021-nystrom-crafting-interpreters-08-statements-and-state',
      lugar: '§8.3',
    },
    { recurso: '06-2023-krishnamurthi-plai-3ed-v3-2-5', lugar: 'pág. 54' },
  ],
});
