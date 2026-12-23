import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'comportamiento-indefinido',
  nombre: 'comportamiento indefinido',
  ingles: 'undefined behavior',
  variantes: ['undefined behavior', 'undefined behaviour', 'UB'],
  necesidad:
    'Sumar 1 al mayor de los `int` da cosas distintas en máquinas distintas, y en alguna para el programa. Obligar a todas a lo mismo costaría instrucciones en cada suma, y la norma prefirió no decir qué pasa.',
  definicion:
    'El de un programa que hace algo para lo que la norma no pone ningún requisito. Vale cualquier resultado, y el compilador no tiene que avisar ni que contar con ese caso.',
  frontera:
    'Es de una ejecución. El mismo programa puede estar bien con unos datos y salirse con otros. Tampoco quiere decir que vaya a fallar, y muchas veces hace justo lo que se esperaba.',
  falsosAmigos: [
    {
      palabra: 'comportamiento no especificado',
      idioma: 'es',
      aclaracion:
        'Ahí la norma da varias posibilidades y se queda con una, sin decir cuál. El programa sigue siendo correcto.',
    },
    {
      palabra: 'undefined',
      idioma: 'en',
      aclaracion: 'El de JavaScript es un valor del lenguaje, con reglas que dicen lo que hace.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El anexo J.2 de C23 junta 221 casos, repartidos por toda la norma.',
      codigo: 'INT_MAX + 1',
    },
    cpp: {
      como: 'Como en C. Hasta C++23, la norma se desentiende también de lo que el programa hiciera antes de llegar ahí. C++26 conserva lo que quede antes de un punto de control.',
    },
    java: {
      como: 'El lenguaje no lo tiene. Una suma que no cabe da la vuelta, y un índice malo lanza una excepción.',
    },
    python: { como: 'No lo hay en el lenguaje. Un módulo escrito en C puede traerlo.' },
    rust: { como: 'Solo se puede llegar a él desde un bloque `unsafe`.', codigo: 'unsafe { *p }' },
    cuda: { como: 'Es el de C++, y a él se suma lo que no garantiza la tarjeta.' },
  },
  vecinos: [
    {
      termino: 'comportamiento-no-especificado',
      vinculo: 'se-distingue-de',
      explicacion: 'Uno no promete nada, y el otro promete que será una de unas cuantas cosas.',
    },
    {
      termino: 'desbordamiento-aritmetico',
      vinculo: 'se-distingue-de',
      explicacion: 'El desbordamiento es que el resultado no cabe. Que sea indefinido depende del lenguaje.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§3.5.3' },
    { recurso: '04-guia_curso-2010-regehr-ub', lugar: '«A Model for Undefined Behavior»' },
  ],
});
