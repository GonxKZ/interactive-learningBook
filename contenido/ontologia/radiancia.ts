import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'radiancia',
  nombre: 'radiancia',
  ingles: 'radiance',
  variantes: ['radiance', 'luminancia', 'luminance'],
  necesidad:
    'Una hoja de papel se ve igual de blanca de cerca que de lejos, aunque de lejos llegue menos luz suya al ojo. Hace falta una medida que no cambie al alejarse.',
  definicion:
    'La luz que pasa por un sitio en una dirección, por cada metro cuadrado visto de frente y por cada trozo de ángulo. Es lo que mide un píxel, y lo que calcula un sombreador.',
  frontera:
    'La irradiancia es otra cosa, la suma de la que llega a una superficie desde todas partes. Con la sensibilidad del ojo dentro, la radiancia se llama luminancia y se mide en candelas por metro cuadrado.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'ecuacion-de-render', vinculo: 'parte-de', explicacion: 'Es lo que aparece a los dos lados.' },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 43, pp. 382-384' },
    { recurso: '15_pap_2014_lagarde_de_rousiers_moving_frostbite_to_pbr_v3', lugar: '§ 4.3, tabla 5' },
  ],
});
