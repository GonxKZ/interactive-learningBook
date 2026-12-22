import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'nombre',
  nombre: 'nombre',
  ingles: 'name',
  variantes: ['name'],
  necesidad:
    'Al leer `saldo = saldo + 1` hay que separar la palabra escrita de aquello a lo que se refiere. La palabra es una sola; aquello puede cambiar de una línea a otra, o existir muchas veces a la vez, una por cada llamada en curso a la misma función.',
  definicion:
    'Palabra del código que una declaración asocia a una entidad: un objeto, una función, un tipo, un espacio de nombres. Dentro de su [[ambito|ámbito]], escribir el nombre es referirse a esa entidad.',
  frontera:
    'En C, C++, Java y Rust qué designa cada aparición de un nombre se sabe leyendo el código, sin ejecutarlo. En Python un nombre se ata a un objeto cada vez que se ejecuta una asignación, y la siguiente puede atarlo a otro, incluso de otro tipo.',
  falsosAmigos: [
    {
      palabra: 'variable',
      idioma: 'es',
      aclaracion:
        'Se usa a menudo como si fuera lo mismo, y no lo es. En C y C++ una variable es un objeto declarado, y su nombre es solo la palabra que lo designa: una función recursiva tiene una sola palabra `n` y tantos objetos `n` como llamadas en curso.',
    },
    {
      palabra: 'identificador',
      idioma: 'es',
      aclaracion:
        'Es la palabra tal como se escribe. Pasa a ser un nombre cuando una declaración la pone a designar algo: `saldo` es un identificador aunque nadie lo haya declarado.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma habla de identificadores que designan un objeto, una función, una etiqueta, un tipo definido con `typedef` y otras cosas. El mismo identificador puede designar entidades distintas en distintos puntos del programa.',
    },
    cpp: {
      como: 'Todo nombre lo introduce una declaración, y lo que designa se llama entidad: un valor, un objeto, una referencia, una función, un tipo, un espacio de nombres, una plantilla y unas cuantas cosas más.',
    },
    java: {
      como: 'Un nombre sirve para referirse a algo declarado en el programa. Puede ser simple, como `saldo`, o cualificado, como `cuenta.saldo`.',
    },
    python: {
      como: 'Los nombres se refieren a objetos, y los introducen las operaciones que los atan: una asignación, un `def`, un `class`, un `import`, la variable de un `for`.',
      codigo: 'x = 1          # x se refiere a un entero\nx = "uno"      # ahora, a un texto',
    },
    rust: {
      como: 'Una declaración introduce un nombre que se refiere a una entidad: un tipo, una función, una variable, una etiqueta de bucle, un *lifetime*. La resolución de nombres se hace al compilar.',
    },
    cuda: {
      como: 'El de C++: un kernel es una función de C++ marcada con `__global__`, y sus nombres siguen las mismas reglas.',
    },
  },
  vecinos: [],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.1, párr. 3 a 5' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.1, párr. 1' },
  ],
});
