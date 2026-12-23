import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prueba-a-a',
  nombre: 'prueba A/A',
  ingles: 'A/A test',
  variantes: ['A/A', 'A/A test', 'pruebas A/A'],
  necesidad:
    'Una versión ha salido un 4 % más rápida que otra. Antes de creerlo hay que saber qué diferencia sale cuando no hay ninguna.',
  definicion:
    'Comparación en la que las dos versiones son el mismo programa. Las diferencias que aparecen son del montaje, y dicen a partir de qué tamaño se puede creer otra.',
  frontera:
    'Que salga bien no dice que el experimento esté libre de sesgo. Encuentra el ruido y lo que cambia con el tiempo, pero no una ventaja que solo tenga una de las versiones que se quieren comparar de verdad.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sesgo-de-medida',
      vinculo: 'se-distingue-de',
      explicacion:
        'La prueba es una manera de buscarlo. Lo encuentra si viene del orden o del momento en que se mide cada versión.',
    },
  ],
  citas: [
    { recurso: 'slotin-2022-alg13-benchmark_noise', lugar: 'último apartado, sobre las pruebas A/B' },
    { recurso: 'georges-2007-statistical-eval', lugar: '§3.3, p. 7' },
  ],
});
