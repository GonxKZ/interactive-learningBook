import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'memoria-dinamica',
  nombre: 'memoria dinámica',
  ingles: 'dynamic memory',
  variantes: ['memoria asignada dinámicamente'],
  necesidad:
    'Una lista que crece mientras se lee un archivo no tiene un tamaño que se pueda escribir en el programa, y una partícula que crea una función tiene que seguir viva cuando la función ya ha terminado. Ni las variables estáticas ni las automáticas sirven para eso.',
  definicion:
    'Memoria que un programa pide mientras se ejecuta, con el tamaño que haga falta en ese momento, y que conserva hasta que alguien la libera.',
  frontera:
    'La diferencia está en cuándo empieza y acaba. El sitio puede cambiar, porque un trozo grande de `malloc` puede venir de páginas que glibc ha pedido aparte, fuera del montón. Y lo que da `alloca` se pide al ejecutar, pero desaparece con la función, así que es memoria de la pila.',
  falsosAmigos: [
    {
      palabra: 'heap',
      idioma: 'en',
      aclaracion:
        'En español se le llama montón. Es el nombre de la zona de la que sale casi toda la memoria dinámica, y también el de una estructura de datos con forma de árbol, el montículo, que no tiene nada que ver.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se pide con `malloc`, `calloc`, `realloc` o `aligned_alloc` y se libera con `free`.',
      codigo: 'int *v = malloc(n * sizeof *v);\nif (v == nullptr) { return 1; }\nfree(v);',
    },
    cpp: {
      como: 'Una expresión `new` pide el sitio y construye el objeto. `delete` lo destruye y libera el sitio. Casi siempre lo hacen por dentro los contenedores y los punteros inteligentes.',
    },
    java: {
      como: 'Todos los objetos y los arrays se crean así, con `new`. No hay nada equivalente a `free`, y del final se encarga el recolector.',
    },
    python: {
      como: 'Todos los valores son objetos que el intérprete pide y libera por su cuenta. Un programa no elige dónde se guardan.',
    },
    rust: {
      como: '`Box::new`, `Vec` o `String` piden memoria, y se libera sola cuando desaparece el valor que la tiene.',
    },
    cuda: {
      como: 'El programa que corre en la CPU la pide en la tarjeta con `cudaMalloc` y la libera con `cudaFree`. Dentro de una función del dispositivo también hay `malloc`, sobre un montón de 8 MB si no se pide otro tamaño.',
    },
  },
  vecinos: [
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'presupone',
      explicacion:
        'Es una de las duraciones posibles, la que no va atada ni a un bloque ni al programa entero.',
    },
    {
      termino: 'propiedad',
      vinculo: 'presupone',
      explicacion: 'Como nadie la libera sola, hay que saber en cada momento quién tiene que hacerlo.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2026-gnu-glibc-memory-manual', lugar: '§3.2.1.1' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§7.24.3, párr. 1' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.5.5' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.3.3.1 y §5.3.7.4' },
  ],
});
