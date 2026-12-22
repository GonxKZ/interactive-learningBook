import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vida-util',
  nombre: 'vida útil',
  ingles: 'lifetime',
  variantes: ['lifetime', 'tiempo de vida'],
  necesidad:
    'Un programa puede guardar la dirección de un objeto más tiempo del que dura el objeto. Para explicar por qué falla un puntero así hace falta nombrar el intervalo en el que el objeto existe y se puede usar.',
  definicion:
    'Parte de la ejecución de un programa durante la cual un [[objeto]] existe: tiene su almacenamiento reservado, conserva su dirección y guarda el último valor que se le escribió.',
  frontera:
    'La idea de que un objeto vive mientras su nombre está a la vista solo vale para las variables locales corrientes. Un objeto estático vive todo el programa aunque su nombre solo se vea dentro de una función, uno pedido con `malloc` vive hasta el `free`, sea cual sea el nombre que lo señale, y los temporales mueren, en general, al terminar la expresión completa que los contiene.',
  falsosAmigos: [
    {
      palabra: 'lifetime',
      idioma: 'en',
      aclaracion:
        "En Rust casi siempre nombra otra cosa: la región del programa en la que una referencia es válida, que el compilador comprueba al compilar y se escribe `'a`. Está relacionada con la vida útil del valor al que apunta, pero no es ella.",
    },
    {
      palabra: 'duración',
      idioma: 'es',
      aclaracion:
        'En el habla corriente sería lo mismo. En C y C++, la duración de almacenamiento es una clase (estática, de hilo, automática o asignada) y la vida útil, el intervalo concreto que le toca a cada objeto.',
    },
  ],
  lenguajes: {
    c: {
      como: 'La norma la define para todo objeto: es la parte de la ejecución en la que su almacenamiento está garantizado. Usar un objeto, o un puntero a él, después de que termine es comportamiento indefinido.',
      codigo:
        'int *p;\n{\n    int x = 42;\n    p = &x;\n}\n/* x ya no vive: leer *p es comportamiento indefinido */',
    },
    cpp: {
      como: 'Empieza cuando el objeto tiene sitio y ha terminado de inicializarse, y acaba cuando arranca su destructor o cuando su almacenamiento se libera o se reutiliza. Un objeto puede tener sitio y no estar vivo todavía.',
    },
    java: {
      como: 'Un objeto existe desde que lo crea `new`. El programa no puede destruirlo: cuando ningún hilo puede llegar ya a él, el recolector puede reclamar su almacenamiento.',
    },
    python: {
      como: 'Un objeto sigue existiendo al menos mientras se pueda llegar a él. Después, el intérprete puede reclamarlo cuando le convenga; CPython lo hace casi siempre en el acto, pero el lenguaje no lo garantiza.',
    },
    rust: {
      como: 'Un valor vive hasta que se destruye, y eso ocurre cuando la variable que es su dueña sale de ámbito: entonces se ejecuta su destructor. El compilador comprueba que ninguna referencia dure más que el valor al que apunta.',
    },
    cuda: {
      como: 'Además de las reglas de C++, cada variable del dispositivo vive según dónde se guarda: una `__shared__`, lo que su bloque de hilos; una `__device__`, lo que el programa o el contexto de CUDA; una local de un kernel, lo que su hilo.',
    },
  },
  vecinos: [
    {
      termino: 'objeto',
      vinculo: 'presupone',
      explicacion: 'La vida útil es siempre la de un objeto o, en C++, la de una referencia.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.2.4, párr. 2' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.3, párr. 1' },
  ],
});
