import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'grafo-de-interferencia',
  nombre: 'grafo de interferencia',
  ingles: 'interference graph',
  variantes: ['grafos de interferencia', 'interference graphs'],
  necesidad:
    'Para repartir registros hay que saber qué valores no pueden estar en el mismo. Son muchas parejas, y no salen de mirar el texto del programa.',
  definicion:
    'Un dibujo con un punto por cada valor y una raya entre cada dos que no pueden compartir registro, porque uno nace mientras el otro todavía hace falta. Repartir los registros es pintar los puntos de modo que dos unidos nunca tengan el mismo color, con tantos colores como registros.',
  frontera:
    'No dice nada del orden en que se ejecutan las instrucciones ni de cuántas veces. Dos valores unidos por una copia no se rayan por eso, porque contienen lo mismo y pueden estar juntos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'variable-viva',
      vinculo: 'presupone',
      explicacion: 'Las rayas salen de saber qué valores están vivos detrás de cada instrucción.',
    },
    {
      termino: 'grafo-de-flujo-de-control',
      vinculo: 'se-distingue-de',
      explicacion: 'En ese, los puntos son bloques de código, y las flechas, los saltos.',
    },
  ],
  citas: [
    { recurso: '06-2014-cmu-15411-pfenning-03-register-allocation', lugar: '§2 y 3, p. L3.2 y L3.3' },
    { recurso: '06-1996-george-appel-iterated-register-coalescing', lugar: 'p. 301' },
  ],
});
