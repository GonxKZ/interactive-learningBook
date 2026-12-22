import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'seccion',
  nombre: 'sección',
  ingles: 'section',
  variantes: ['sección de un archivo objeto'],
  necesidad:
    'Las instrucciones no cambian, las variables sí, y algunas empiezan a cero. Cada cosa necesita una memoria distinta, y colocarlas de una en una en un programa con miles de funciones no lo haría nadie.',
  definicion:
    'Trozo con nombre de un archivo compilado en el que va junto todo lo que tiene las mismas necesidades: `.text` las instrucciones, `.rodata` los datos que no cambian, `.data` las variables que empiezan con un valor y `.bss` las que empiezan en cero.',
  frontera:
    'La crea el compilador y la coloca el enlazador. Cuando el programa está en marcha ya no hace falta, y el procesador no sabe que existió. Los nombres son una costumbre, y se pueden inventar otros.',
  falsosAmigos: [
    {
      palabra: 'segmento',
      idioma: 'es',
      aclaracion:
        'En un ejecutable, un segmento es lo que se carga de una vez y puede juntar varias secciones. El enlazador mira secciones y el cargador, segmentos.',
    },
    {
      palabra: 'sección crítica',
      idioma: 'es',
      aclaracion:
        'Es un trozo de programa que no debe ejecutarse en dos hilos a la vez. Solo comparten la palabra.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'guion-de-enlazado',
      vinculo: 'se-implementa-con',
      explicacion: 'Dice a qué memoria va cada una y en qué orden.',
    },
    {
      termino: 'duracion-de-almacenamiento',
      vinculo: 'se-distingue-de',
      explicacion:
        'La duración dice cuánto vive un objeto. La sección dice dónde lo ha dejado el compilador. Las variables de una función están en la pila y no tienen ninguna.',
    },
  ],
  citas: [
    { recurso: '06-2026-gnu-ld-linker-manual', lugar: '§3.1, p. 61' },
    { recurso: 'memfault-2019-linker-scripts', lugar: 'Section Definitions' },
  ],
});
