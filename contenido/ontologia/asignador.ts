import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'asignador',
  nombre: 'asignador de memoria',
  ingles: 'memory allocator',
  variantes: ['allocator', 'asignador', 'asignadores', 'asignadores de memoria', 'memory allocator'],
  necesidad:
    'El sistema operativo reparte la memoria por páginas, y un programa la quiere en trozos de 24 bytes, de 100 o de 5000. Alguien tiene que pedir páginas, trocearlas y acordarse de qué trozos están libres.',
  definicion:
    'La parte de un programa que entrega trozos de memoria del tamaño que se le pide, los recupera cuando se liberan y decide cuáles vuelve a usar. En C está detrás de `malloc` y `free`.',
  frontera:
    'Trabaja dentro del proceso, con memoria que ya ha pedido al sistema operativo. El núcleo también tiene los suyos para repartir los marcos y sus propias estructuras. Un recolector de basura necesita uno debajo, y lo que añade es averiguar solo qué se puede liberar.',
  falsosAmigos: [
    {
      palabra: 'asignación',
      idioma: 'es',
      aclaracion:
        'La misma palabra se usa para dar un valor a una variable, que en inglés es *assignment*. Aquí es *allocation*, reservar memoria.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El de la biblioteca, con `malloc`, `calloc`, `realloc` y `free`. Un programa puede escribir el suyo y usarlo con otros nombres.',
      codigo: 'char *p = malloc(100);\nfree(p);',
    },
    cpp: {
      como: 'En las bibliotecas de GCC y de Clang, `new` y `delete` acaban llamando a `malloc` y `free`. Además, los contenedores de la biblioteca reciben como parámetro el asignador que tienen que usar.',
      codigo: 'std::vector<int, MiAsignador<int>> v;',
    },
    java: {
      como: 'Está dentro de la máquina virtual y no se ve. `new` puede quedarse en avanzar un puntero, cuando el recolector deja la memoria libre toda junta.',
    },
    python: {
      como: 'CPython tiene uno propio para objetos pequeños, por encima de `malloc`.',
    },
    rust: {
      como: 'El del sistema, salvo que el programa elija otro con `#[global_allocator]`.',
      codigo: '#[global_allocator]\nstatic A: std::alloc::System = std::alloc::System;',
    },
    cuda: {
      como: '`cudaMalloc` reparte la memoria de la GPU desde la CPU. Los kernels tienen además un montón pequeño, con su propio `malloc`.',
    },
  },
  vecinos: [
    {
      termino: 'fragmentacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Es lo que un asignador intenta que no ocurra, sin poder impedirlo del todo.',
    },
  ],
  citas: [
    { recurso: '04-paper-1995-wilson-alloc-1995', lugar: 'págs. 5 y 6' },
    { recurso: '03-libro-2023-ostep-17-vm-freespace', lugar: 'págs. 1 y 2' },
  ],
});
