import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'vma',
  nombre: 'VMA',
  ingles: 'virtual memory address',
  variantes: ['dirección de ejecución'],
  necesidad:
    'Las instrucciones llevan dentro la dirección de las variables que usan, y esa tiene que ser la que tengan con el programa en marcha, aunque los bytes hayan viajado en otra memoria.',
  definicion:
    'La dirección que tiene una sección cuando el programa se está ejecutando. Es la que usan las instrucciones.',
  frontera:
    'La decide el enlazador, y nadie comprueba después que los bytes hayan llegado ahí. Si el arranque no los copia, las instrucciones leen lo que hubiera. En un chip, la de una variable es la que da `&` en C. En un ejecutable que vale en cualquier dirección, como casi todos los de Linux, el cargador les suma después a todas la dirección en la que lo ha puesto.',
  falsosAmigos: [
    {
      palabra: 'virtual',
      idioma: 'es',
      aclaracion:
        'Un chip sin MMU no tiene memoria virtual, y sus secciones tienen VMA igualmente. El nombre es del enlazador, que lo usa en todas las máquinas.',
    },
    {
      palabra: 'VMA',
      idioma: 'en',
      aclaracion:
        'Dentro de Linux, las mismas letras son *virtual memory area*, cada uno de los trozos del mapa de un proceso.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'lma',
      vinculo: 'se-distingue-de',
      explicacion: 'La LMA es donde se cargan los bytes. Casi siempre es la misma, y en `.data` no.',
    },
    {
      termino: 'direccion',
      vinculo: 'presupone',
      explicacion: 'Es la dirección de siempre, la que ve el programa, vista desde el enlazador.',
    },
  ],
  citas: [{ recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' }],
});
