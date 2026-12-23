import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funcion-de-asignacion-de-memoria',
  nombre: 'función de asignación de memoria',
  ingles: 'allocation function',
  variantes: ['funciones de asignación de memoria', 'allocation functions', 'operator new'],
  necesidad:
    'Un programa puede querer que sus objetos salgan de un pool, o saber cuánta memoria pide cada parte. Para eso hay que cambiar de dónde vienen los bytes sin tocar cada `new`.',
  definicion:
    'En C++, función llamada `operator new` u `operator new[]` que recibe un número de bytes y da la dirección de un trozo de [[almacenamiento]] al menos de ese tamaño. No construye nada. Su pareja, `operator delete`, lo libera.',
  frontera:
    'La que recibe una dirección y la da por respuesta también se llama así, aunque no asigne memoria. Las globales se pueden sustituir en todo el programa y las de una clase solo cuentan para ella y sus derivadas. Que por debajo usen `malloc` es habitual, y la norma no lo dice.',
  falsosAmigos: [
    {
      palabra: 'asignación',
      idioma: 'es',
      aclaracion:
        'En `x = 3` se asigna un valor a un objeto que ya existe. Aquí se consigue sitio para uno que todavía no.',
    },
    {
      palabra: 'allocator',
      idioma: 'en',
      aclaracion:
        'Un asignador es el objeto que un contenedor de la biblioteca usa para pedir y liberar. El de siempre, `std::allocator`, acaba llamando a esta función.',
    },
  ],
  lenguajes: {
    c: { como: 'Son `malloc`, `calloc` y `aligned_alloc`. No se eligen según el tipo.' },
    cpp: {
      como: 'Se declara fuera de las clases o dentro de una.',
      codigo: 'void* operator new(std::size_t bytes);',
    },
    java: { noExiste: 'La memoria la reparte la máquina virtual, y un programa no puede poner la suya.' },
    python: {
      noExiste:
        'Se puede cambiar desde C, con las funciones de CPython para eso, y no desde el propio lenguaje.',
    },
    rust: {
      como: 'El rasgo `GlobalAlloc`, con dos funciones obligatorias, `alloc` y `dealloc`. Se elige para todo el programa con `#[global_allocator]`.',
    },
    cuda: { como: 'En la CPU vale lo de C++. Para la memoria de la GPU están `cudaMalloc` y sus variantes.' },
  },
  vecinos: [
    {
      termino: 'expresion-new',
      vinculo: 'se-distingue-de',
      explicacion: 'La expresión llama a la función y después construye.',
    },
    {
      termino: 'almacenamiento',
      vinculo: 'presupone',
      explicacion: 'Es lo que da, sitio sin ningún objeto con constructor dentro.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§6.7.5.5.2 y §17.6.3' },
    { recurso: '05-1993-stroustrup-hopl2-history-of-cpp-1979-1991', lugar: '§3.3.6, pág. 26' },
  ],
});
