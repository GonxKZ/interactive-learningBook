import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-saltos',
  nombre: 'tabla de saltos',
  ingles: 'jump table',
  variantes: ['tablas de saltos'],
  necesidad: 'Un `switch` con cien casos no debería hacer cien comparaciones.',
  definicion:
    '[[array|Array]] con las direcciones de varios trozos de código. El programa usa un número como índice, lee una dirección y salta a ella.',
  frontera:
    'Solo compensa si los valores de los casos están juntos, porque los huecos también ocupan sitio. Las entradas pueden ser direcciones completas o distancias que se suman a la dirección de la tabla. Antes de usarla hay que comprobar que el número está dentro.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'salto',
      vinculo: 'presupone',
      explicacion: 'El último paso es un salto a la dirección leída.',
    },
    {
      termino: 'array',
      vinculo: 'es-un',
      explicacion: 'Es un array cuyos elementos son direcciones de código.',
    },
  ],
  citas: [{ recurso: 'cmu-15213-2015-06-machine-control', lugar: 'diapositivas 32-36' }],
});
