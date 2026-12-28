import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'microfaceta',
  nombre: 'microfaceta',
  ingles: 'microfacet',
  variantes: ['microfacet', 'microfacetas', 'modelo de microfacetas'],
  necesidad:
    'El brillo de una bola lijada es ancho y apagado, y el de una pulida, pequeño y fuerte, con el mismo material. Falta algo que diga cómo está la superficie por dentro de cada píxel.',
  definicion:
    'Un espejo tan pequeño que no se ve suelto. Se supone que una superficie está hecha de muchos, cada uno mirando a un lado, y la rugosidad dice cuánto se desordenan.',
  frontera:
    'Es una estadística. Nadie guarda los espejitos, y solo se cuenta qué parte de ellos mira hacia cada lado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'brdf',
      vinculo: 'parte-de',
      explicacion: 'Con ellos se calcula el brillo de casi todos los materiales de un juego.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, pp. 379 y 380' },
    { recurso: '15_pap_2013_karis_real_shading_unreal_engine_4_siggraph', lugar: 'p. 3' },
  ],
});
