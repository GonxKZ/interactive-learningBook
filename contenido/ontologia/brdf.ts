import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'brdf',
  nombre: 'BRDF',
  ingles: 'bidirectional reflectance distribution function',
  variantes: [
    'bidirectional reflectance distribution function',
    'función de reflectancia',
    'reflectancia bidireccional',
  ],
  necesidad:
    'Un espejo y una pared reciben la misma luz y no se parecen en nada. Hay que decir en qué se distinguen con una función.',
  definicion:
    'Una función que recibe dos direcciones, la de la luz y la de los ojos, y dice qué parte de lo que llega por la primera sale por la segunda. Cada material tiene la suya.',
  frontera:
    'Tiene que dar lo mismo al cambiar las dos direcciones de sitio, y no puede sacar más luz de la que entra. No sirve para la piel o el mármol, en los que la luz sale por otro punto.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'ecuacion-de-render', vinculo: 'parte-de', explicacion: 'Es el factor que pone el material.' },
    {
      termino: 'microfaceta',
      vinculo: 'se-implementa-con',
      explicacion: 'Los juegos la calculan contando espejitos.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, p. 385' },
    { recurso: '15_pap_2012_burley_physically_based_shading_disney_siggraph', lugar: '§ 5.3' },
  ],
});
