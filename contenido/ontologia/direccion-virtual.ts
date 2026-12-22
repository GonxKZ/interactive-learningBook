import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'direccion-virtual',
  nombre: 'dirección virtual',
  ingles: 'virtual address',
  variantes: ['direcciones virtuales', 'virtual address', 'virtual addresses'],
  necesidad:
    'El mismo número, `0x555555558010`, puede llevar a dos bytes distintos en dos procesos. Hace falta una palabra para el número que usa el programa, porque no es el que llega a los chips.',
  definicion:
    'Número con el que un programa nombra un byte de su [[espacio-de-direcciones|espacio de direcciones]]. El procesador lo traduce a una [[direccion-fisica|dirección física]] en cada acceso, y qué sale depende del proceso que esté corriendo.',
  frontera:
    'No todas llevan a algún sitio. La mayoría de las direcciones virtuales de un proceso no tienen marco, y usarlas provoca un fallo. Intel llama *lineal* a esta dirección, porque en sus procesadores hay otra anterior, la *lógica*, que lleva un segmento delante.',
  falsosAmigos: [
    {
      palabra: 'logical address',
      idioma: 'en',
      aclaracion:
        'En Linux, una dirección lógica es la de una parte del núcleo del sistema operativo que se traduce restando un número fijo. En los manuales de Intel es la pareja de segmento y desplazamiento. En ninguno de los dos casos es lo mismo que una dirección virtual cualquiera.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Es lo que da `&x`, lo que guarda un puntero y lo que escribe `printf` con `%p`. La norma de C no dice que las direcciones sean virtuales. Lo son en cualquier programa que corra sobre un sistema operativo con memoria virtual.',
      codigo: 'int x = 1;\nprintf("%p\\n", (void *)&x);',
    },
    cpp: { como: 'Igual que en C, con `&x` o con `std::addressof(x)`.' },
    java: {
      noExiste:
        'El lenguaje no deja ver direcciones. Una referencia lleva a un objeto, y el recolector puede moverlo sin que el programa lo note.',
    },
    python: {
      como: 'El lenguaje no las enseña, pero en CPython `id(objeto)` devuelve la dirección virtual en la que está.',
    },
    rust: { como: 'La de un puntero crudo o una referencia, que se escribe con `{:p}`.' },
    cuda: {
      como: 'Los punteros del programa y los de la tarjeta también son virtuales. La tarjeta tiene sus propias tablas para traducirlos.',
    },
  },
  vecinos: [
    {
      termino: 'direccion-fisica',
      vinculo: 'se-distingue-de',
      explicacion:
        'La virtual la escribe el programa y la física llega a la memoria. Entre las dos está la traducción, que cambia de un proceso a otro.',
    },
    {
      termino: 'espacio-de-direcciones',
      vinculo: 'parte-de',
      explicacion: 'El espacio de un proceso es el conjunto de todas las que puede usar.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-15-vm-mechanism', lugar: '§15.3' },
    { recurso: '03-especificacion-2025-linux-mm-concepts', lugar: '«Virtual Memory Primer»' },
  ],
});
