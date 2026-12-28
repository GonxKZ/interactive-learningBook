import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'textura-virtual',
  nombre: 'textura virtual',
  ingles: 'virtual texture',
  variantes: ['texturas virtuales', 'virtual texturing', 'virtual texture'],
  necesidad:
    'Todas las texturas de una ciudad no caben en la tarjeta, y en cada imagen se ve un trozo de unas pocas.',
  definicion:
    'Textura enorme de la que solo están en memoria las páginas que se ven, con una tabla que dice dónde ha quedado cada una.',
  frontera:
    'Una página que se acaba de pedir tarda en llegar, y mientras tanto se usa otra más borrosa. Tiene que haber alguna de las borrosas cargada siempre.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-virtual',
      vinculo: 'se-distingue-de',
      explicacion:
        'También tiene páginas y tabla. Pero aquí si falta una página no se para nadie a esperarla, y se pinta con la que haya.',
    },
  ],
  citas: [
    { recurso: '15_pap_2015_haar_aaltonen_gpu_driven_rendering_pipelines', lugar: 'p. 40' },
    { recurso: '15_pap_2021_karis_stubbe_wihlidal_nanite_siggraph', lugar: 'p. 4' },
  ],
});
