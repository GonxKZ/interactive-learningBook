import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'funtor-aplicativo',
  nombre: 'funtor aplicativo',
  ingles: 'applicative functor',
  variantes: ['funtores aplicativos', 'aplicativo', 'aplicativos', 'applicative functor', 'applicative'],
  necesidad:
    'Hay varios cálculos que pueden fallar, o que cuestan un viaje a otro ordenador, y ninguno necesita el resultado de los demás. Si se encadenan, el segundo espera al primero sin motivo.',
  definicion:
    'Funtor con dos operaciones más. Una convierte un valor en un cálculo que solo lo da, y otra junta un cálculo que da una función con otro que da su argumento. Con ellas se aplica una función corriente a varios cálculos independientes.',
  frontera:
    'Todos los cálculos están decididos antes de empezar. Si el resultado de uno tiene que elegir cuál es el siguiente, hace falta una mónada. Toda mónada se puede usar como aplicativo, y al revés no.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'funtor',
      vinculo: 'es-un',
      explicacion: 'Se puede aplicar una función a lo de dentro, y algo más.',
    },
    {
      termino: 'monada',
      vinculo: 'se-distingue-de',
      explicacion: 'En una mónada, un cálculo puede depender de lo que ha dado el anterior.',
    },
  ],
  citas: [
    { recurso: '09-2008-mcbride-paterson-applicative-programming-with-effects', lugar: '§2 y §5, pp. 3 y 7' },
  ],
});
