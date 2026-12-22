import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'objeto',
  nombre: 'objeto',
  ingles: 'object',
  variantes: ['object'],
  necesidad:
    'Un programa maneja datos que no tienen nombre, como cada casilla de un array o lo que devuelve `malloc`, y nombres que en cada llamada a una función designan un dato distinto. Hace falta una palabra para el dato mismo, el que ocupa sitio en la memoria, sin pasar por cómo se llama.',
  definicion:
    'Zona de almacenamiento de un programa en marcha cuyo contenido puede representar un valor. Cómo se leen sus bytes lo dice su tipo, y solo existe mientras dura su [[vida-util|vida útil]].',
  frontera:
    'Esta es la definición de C y C++, y vale igual para un `int` suelto que para una estructura enorme. Java la estrecha: allí solo son objetos las instancias de clases y los arrays, y un `int` guardado en una variable no lo es. Python la ensancha: todo dato es un objeto, también los números y las funciones.',
  falsosAmigos: [
    {
      palabra: 'object',
      idioma: 'en',
      aclaracion:
        'En los textos sobre programación orientada a objetos es la instancia de una clase, con sus métodos. Las normas de C y C++ no piden nada de eso: un `char` suelto es un objeto.',
    },
    {
      palabra: 'trait object',
      idioma: 'en',
      aclaracion:
        'En Rust es un valor de otro tipo, opaco, del que solo se sabe qué *traits* cumple (`dyn Trait`). Nombra una forma de usar valores, no el dato que ocupa memoria.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma lo define como una región de almacenamiento cuyo contenido puede representar valores. No necesita nombre: cada llamada a `malloc` que sale bien da un puntero a un objeto nuevo, separado de todos los demás.',
      codigo:
        'int n = 3;                    /* un objeto con nombre */\nint *p = malloc(sizeof *p);   /* *p: un objeto sin nombre */',
    },
    cpp: {
      como: 'Lo crean, entre otras cosas, una definición, una expresión `new` o la aparición de un temporal. Tiene tipo y duración de almacenamiento, y puede tener nombre o no tenerlo. Una función no es un objeto, ocupe memoria o no.',
    },
    java: {
      como: 'Solo son objetos las instancias de clases y los arrays, y al programa nunca le llegan ellos: le llegan referencias que apuntan a ellos. Un `int` o un `double` guardados en una variable son valores, no objetos.',
      codigo:
        'int n = 3;                  // un valor, no un objeto\nint[] v = new int[3];       // v guarda una referencia a un objeto',
    },
    python: {
      como: 'Todo dato es un objeto, con identidad, tipo y valor. Los nombres no contienen objetos: se refieren a ellos.',
    },
    rust: {
      como: 'La referencia del lenguaje razona con *valores* y con los *lugares* (*places*) de memoria que los guardan. Cuando dice *object* suele ser en *trait object*, que es otra cosa.',
    },
    cuda: {
      como: 'El de C++. Dónde está cada objeto lo decide su declaración: en la memoria global de la GPU, en la compartida de un bloque de hilos o en los registros y la memoria local de cada hilo.',
    },
  },
  vecinos: [
    {
      termino: 'nombre',
      vinculo: 'se-distingue-de',
      explicacion:
        'El nombre está escrito en el código; el objeto ocupa memoria mientras el programa corre. Hay objetos sin nombre, y nombres que no designan ningún objeto, como el de una función.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.18' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.2, párr. 1' },
  ],
});
