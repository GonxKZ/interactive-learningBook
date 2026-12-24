import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'filtro-xor',
  nombre: 'filtro xor',
  ingles: 'xor filter',
  variantes: ['filtros xor', 'binary fuse', 'filtro binary fuse', 'filtros binary fuse'],
  necesidad:
    'Muchos conjuntos se preparan una vez y no cambian, y entonces se puede trabajar más al construir el filtro para que ocupe menos.',
  definicion:
    'Array de huellas en el que a cada clave le tocan tres casillas, rellenadas de forma que el o exclusivo de las tres dé la huella de esa clave.',
  frontera:
    'Hace falta tener todas las claves al construirlo, y después no se puede meter ninguna más. El binary fuse es el mismo, con las tres casillas en trozos seguidos de la tabla, y ocupa menos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'filtro-de-bloom',
      vinculo: 'alternativa-a',
      explicacion: 'Con la misma memoria falla menos, y no se le puede añadir nada.',
    },
    {
      termino: 'hashing-perfecto',
      vinculo: 'se-distingue-de',
      explicacion:
        'Las dos cosas trabajan más al construir porque el conjunto no cambia. Aquí las casillas se comparten.',
    },
  ],
  citas: [
    { recurso: 'graf-lemire-2020-xor-filters', lugar: '§3, pp. 3-7' },
    { recurso: 'graf-lemire-2022-binary-fuse', lugar: '§3, pp. 3-6' },
  ],
});
