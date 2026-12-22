import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ciclo-de-instruccion',
  nombre: 'ciclo de instrucción',
  ingles: 'fetch–decode–execute cycle',
  variantes: ['ciclos de instrucción', 'fetch-execute cycle', 'instruction cycle'],
  necesidad:
    'Una máquina con las instrucciones en la memoria hace siempre lo mismo, diga lo que diga el programa: ir a por la siguiente, ver qué pide y hacerlo. Hay que poder nombrar esa vuelta.',
  definicion:
    'Lo que hace un procesador con cada [[instruccion|instrucción]]: buscarla en la [[memoria]], decodificarla, traer sus datos, ejecutarla y guardar el resultado.',
  frontera:
    'En la máquina de este capítulo una vuelta acaba antes de que empiece la siguiente. Un procesador actual tiene muchas instrucciones a la vez en distintos momentos de su vuelta, y así acaba varias en cada ciclo de reloj.',
  falsosAmigos: [
    {
      palabra: 'ciclo de reloj',
      idioma: 'es',
      aclaracion: 'Es el tiempo entre dos subidas del reloj. Un ciclo de instrucción dura varios.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ciclo-de-reloj',
      vinculo: 'se-distingue-de',
      explicacion:
        'Uno mide lo que hace la máquina con una orden, y el otro es el tictac con el que lo hace.',
    },
    {
      termino: 'contador-de-programa',
      vinculo: 'presupone',
      explicacion: 'Dice de qué celda hay que traer la siguiente.',
    },
  ],
  citas: [
    { recurso: 'bartlett-2004-programming-ground-up', lugar: 'cap. 2, p. 9 y 10' },
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.3 y §5.6' },
  ],
});
