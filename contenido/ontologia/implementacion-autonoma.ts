import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'implementacion-autonoma',
  nombre: 'implementación autónoma',
  ingles: 'freestanding implementation',
  variantes: ['freestanding', 'ejecución autónoma'],
  necesidad:
    'Un programa para un microcontrolador no tiene archivos, ni pantalla, ni nadie que lo arranque. Exigirle `printf` al compilador dejaría fuera a todas esas máquinas.',
  definicion:
    'La que acepta el lenguaje entero y solo una parte pequeña de la biblioteca, la que no necesita un sistema operativo debajo.',
  frontera:
    'Cada edición cambia la lista de cabeceras. Con C23 han entrado `<stdbit.h>` y casi toda `<string.h>`. Y no es lo mismo que «sin biblioteca», porque hay unas cuantas cabeceras que tiene que traer.',
  falsosAmigos: [
    {
      palabra: 'autónomo',
      idioma: 'es',
      aclaracion:
        'No quiere decir que el programa decida solo. Quiere decir que se ejecuta sin apoyarse en un sistema operativo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'entorno-autonomo',
      vinculo: 'se-distingue-de',
      explicacion:
        'El entorno es donde se ejecuta el programa. La implementación es el compilador con lo que trae, y la norma dice qué parte tiene que traer.',
    },
    {
      termino: 'implementacion-conforme',
      vinculo: 'es-un',
      explicacion:
        'Es una de las dos formas de ser conforme. La otra da un entorno anfitrión, con la biblioteca entera.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§4, párr. 7 y §5.1.2.2' }],
});
