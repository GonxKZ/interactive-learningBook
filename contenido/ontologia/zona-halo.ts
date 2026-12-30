import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'zona-halo',
  nombre: 'halo',
  ingles: 'ghost boundary',
  variantes: ['ghost boundary', 'ghost cells', 'celdas fantasma', 'zona de halo'],
  necesidad:
    'Al cortar una rejilla en trozos, los puntos del borde de cada uno necesitan vecinos que se han quedado en otro trozo.',
  definicion:
    'Franja de puntos alrededor de un trozo de rejilla que se leen para calcular los del trozo, pero que calcula el dueño del trozo de al lado.',
  frontera:
    'Si la memoria es común no hace falta copiarla, solo esperar a que esté escrita. Con memorias separadas hay que mandarla en cada paso. Mide lo que alcance la plantilla, así que una que mire dos puntos más allá necesita un halo de dos.',
  falsosAmigos: [
    {
      palabra: 'borde',
      idioma: 'es',
      aclaracion:
        'El borde de la rejilla entera no tiene a nadie al otro lado, y hay que decidir qué se hace con él. El halo son puntos que existen y que son de otro.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'descomposicion-geometrica',
      vinculo: 'parte-de',
      explicacion: 'Aparece cada vez que se corta una rejilla en trozos.',
    },
  ],
  citas: [
    { recurso: '16_pap_2005_massingill_mattson_sanders_parallel_pattern_language_plpp', lugar: 'p. 21' },
  ],
});
