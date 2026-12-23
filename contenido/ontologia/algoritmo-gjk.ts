import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'algoritmo-gjk',
  nombre: 'GJK',
  ingles: 'Gilbert–Johnson–Keerthi algorithm',
  variantes: ['algoritmo GJK', 'Gilbert, Johnson y Keerthi'],
  necesidad:
    'La distancia entre dos polígonos puede estar entre dos esquinas, entre una esquina y un lado o entre dos lados, y probar todas las parejas crece con el producto.',
  definicion:
    'Procedimiento que calcula la distancia entre dos formas convexas buscando el punto de su diferencia de Minkowski más próximo al origen. Va cambiando un triángulo por otro, y de cada forma solo necesita saber qué esquina está más lejos en una dirección.',
  frontera:
    'Si las formas se han metido una en otra, dice que la distancia es cero y no dice por dónde separarlas.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'fase-estrecha',
      vinculo: 'parte-de',
      explicacion: 'Se usa para las formas que apenas se tocan y para las que todavía no se tocan.',
    },
  ],
  citas: [{ recurso: '15_pap_2010_catto_gjk_distance_algorithm_gdc', lugar: 'pp. 94–111 y 141–158' }],
});
