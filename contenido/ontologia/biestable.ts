import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'biestable',
  nombre: 'biestable',
  ingles: 'flip-flop',
  variantes: ['biestables', 'flip-flop', 'báscula'],
  necesidad:
    'Un circuito que quiera acordarse de un bit necesita dos maneras de estar quieto, una por cada valor, y alguna forma de pasar de una a la otra.',
  definicion:
    'Circuito con dos estados estables que se puede llevar a cualquiera de los dos y que se queda en él mientras no se le mande otra cosa. Guarda un [[bit]].',
  frontera:
    'Dos estados estables son dos en reposo. Entre ellos hay un tercer punto de equilibrio, inestable, en el que el circuito puede quedarse un rato si se le obliga a decidir con las entradas a medio cambiar. Mientras está ahí no guarda ni un 0 ni un 1.',
  falsosAmigos: [
    {
      palabra: 'flip-flop',
      idioma: 'en',
      aclaracion:
        'Muchos textos reservan esa palabra para el que solo copia en el flanco de un reloj y llaman *latch* a los demás. Otros llaman *flip-flop* a todos. Aquí «biestable» vale para todos y, cuando importa, se dice de cuál se trata, SR o por flanco.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'realimentacion',
      vinculo: 'presupone',
      explicacion: 'Cada una de sus dos puertas se sostiene con lo que contesta la otra.',
    },
    {
      termino: 'latch',
      vinculo: 'se-distingue-de',
      explicacion:
        'El biestable por flanco copia su entrada en el instante en que sube el reloj. El latch la copia durante todo el tiempo que tiene permiso.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.3' },
    { recurso: 'shannon-1948-mathematical-theory-communication', lugar: 'p. 1' },
  ],
});
