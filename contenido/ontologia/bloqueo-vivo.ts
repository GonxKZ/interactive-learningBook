import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bloqueo-vivo',
  nombre: 'bloqueo vivo',
  ingles: 'livelock',
  variantes: ['livelock'],
  necesidad:
    'Hay programas que se atascan con todos los hilos en marcha. El procesador va al máximo y no sale ningún resultado, así que quien busque hilos parados no encontrará ninguno.',
  definicion:
    'Situación en la que unos hilos no dejan de hacer cosas y de deshacerlas por culpa de los otros, sin que ninguno avance.',
  frontera:
    'Puede acabarse solo, si algo descoloca a uno de los hilos. Por eso muchas veces se nota como una lentitud que va y viene.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'interbloqueo',
      vinculo: 'se-distingue-de',
      explicacion: 'En un interbloqueo los hilos están quietos y no gastan procesador.',
    },
    {
      termino: 'inanicion',
      vinculo: 'se-distingue-de',
      explicacion: 'En la inanición hay otros que sí avanzan. En el bloqueo vivo no avanza nadie.',
    },
  ],
  citas: [
    { recurso: '03-libro-2023-ostep-32-threads-bugs', lugar: '§32.3, p. 9' },
    { recurso: 'mckenney-2026-perfbook', lugar: '§7.1.2, p. 127 del PDF' },
  ],
});
