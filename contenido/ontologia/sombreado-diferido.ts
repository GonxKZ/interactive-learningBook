import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'sombreado-diferido',
  nombre: 'sombreado diferido',
  ingles: 'deferred shading',
  variantes: ['deferred shading', 'deferred rendering', 'renderizado diferido'],
  necesidad:
    'Con sesenta luces, cada fragmento calcula sesenta sumas, y muchos se tiran después porque aparece algo delante.',
  definicion:
    'Dibujar en dos pasadas. En la primera se guarda de cada píxel lo que hace falta para darle luz, y en la segunda se le da solo a lo que ha quedado a la vista.',
  frontera:
    'Un cristal no cabe, porque en cada píxel solo hay sitio para una superficie. Los objetos transparentes se dibujan después, de la otra manera.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'g-buffer',
      vinculo: 'se-implementa-con',
      explicacion: 'Es donde se guarda lo de la primera pasada.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 41, pp. 351 y 352' },
    { recurso: '15_pap_2012_olsson_billeter_assarsson_clustered_shading_hpg', lugar: '§ 2' },
  ],
});
