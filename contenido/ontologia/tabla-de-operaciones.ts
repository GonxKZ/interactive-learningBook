import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-operaciones',
  nombre: 'tabla de operaciones',
  ingles: 'operations table',
  variantes: ['tablas de operaciones', 'operations table', 'ops table', 'struct de operaciones'],
  necesidad:
    'Leer una tubería y leer un archivo son trabajos distintos, y quien llama a `read` no quiere saber cuál le ha tocado. Alguien tiene que apuntar, para cada cosa abierta, qué función la lee, cuál la escribe y cuál la cierra.',
  definicion:
    'Estructura con un [[puntero-a-funcion|puntero a función]] por operación. Los objetos que se comportan igual apuntan a la misma tabla, y llamar a una operación es leer la casilla de la tabla del objeto y llamar a lo que haya en ella.',
  frontera:
    'En C es una costumbre y el compilador no comprueba que la tabla corresponda a los datos. Una casilla sin rellenar es un puntero nulo, y quien llama tiene que mirarla antes. Añadir una operación obliga a repasar todas las tablas.',
  falsosAmigos: [
    {
      palabra: 'vtable',
      idioma: 'en',
      aclaracion:
        'Es la tabla de operaciones que el compilador de C++ escribe para una clase con funciones virtuales. Lleva además datos para convertir punteros y para saber el tipo en ejecución.',
    },
    {
      palabra: 'jump table',
      idioma: 'en',
      aclaracion:
        'La tabla de saltos la crea el compilador para un `switch` y guarda destinos dentro de una sola función. No la escribe nadie ni la puede cambiar el programa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Una `struct` de punteros a función, casi siempre `static const`, y en cada objeto un puntero a ella.',
      codigo:
        'struct operaciones {\n    double (*area)(const struct figura *);\n    double (*perimetro)(const struct figura *);\n};\n\nf->ops->area(f);',
    },
    cpp: {
      como: 'La escribe el compilador para cada clase con funciones `virtual` y pone el puntero en cada objeto. La norma no nombra la tabla, que es asunto de la ABI.',
    },
    java: {
      como: 'HotSpot, la máquina virtual más usada, guarda una por clase. Los métodos se llaman a través de ella, salvo que el compilador descubra que solo hay un destino posible.',
    },
    python: {
      como: 'En CPython, cada tipo es una estructura de C con casillas para sumar, llamar, comparar o liberar. Los métodos corrientes se buscan aparte, por su nombre, en diccionarios.',
    },
    rust: {
      como: 'La crea el compilador para cada pareja de tipo y rasgo cuando se usa `dyn`. El puntero a la tabla no va en el objeto, sino junto al puntero que lleva a él.',
    },
    cuda: {
      como: 'Vale la de C++, con una condición. Un objeto con funciones virtuales creado en la CPU lleva el puntero a la tabla de la CPU, y no se puede llamar a sus funciones virtuales en la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'puntero-a-funcion',
      vinculo: 'se-implementa-con',
      explicacion: 'La tabla es un puñado de ellos con nombre, uno por operación.',
    },
    {
      termino: 'despacho-dinamico',
      vinculo: 'se-distingue-de',
      explicacion:
        'El despacho dinámico es elegir la función al ejecutar. La tabla es una manera de hacerlo; también se puede con un `switch` o buscando el nombre en un diccionario.',
    },
  ],
  citas: [
    { recurso: '03-especificacion-2025-kdoc-vfs', lugar: '«struct file_operations»' },
    { recurso: '03-libro-2025-xv6-riscv-rev5', lugar: '§10.15, pág. 104' },
  ],
});
