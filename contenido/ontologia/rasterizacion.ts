import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'rasterizacion',
  nombre: 'rasterización',
  ingles: 'rasterization',
  variantes: ['rasterization', 'rasterizar', 'rasterizador'],
  necesidad:
    'Un triángulo son tres puntos con decimales y una pantalla es una rejilla. Hay que decidir qué casillas le tocan.',
  definicion:
    'Averiguar qué píxeles tienen el centro dentro de un triángulo, y calcular para cada uno los datos que salen de mezclar los de los tres vértices.',
  frontera:
    'Lo que da son fragmentos, que todavía no tienen color. Muchos se tiran después porque hay algo delante.',
  falsosAmigos: [
    {
      palabra: 'raster',
      idioma: 'en',
      aclaracion:
        'La rejilla de puntos de una pantalla. Viene de las líneas que dibujaba el haz de un televisor.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'lanzamiento-de-rayos',
      vinculo: 'alternativa-a',
      explicacion:
        'Aquí se coge un triángulo y se buscan sus píxeles. Con rayos se coge un píxel y se busca su triángulo.',
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 5, p. 27' }],
});
