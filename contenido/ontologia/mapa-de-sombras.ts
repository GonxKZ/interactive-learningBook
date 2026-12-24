import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'mapa-de-sombras',
  nombre: 'mapa de sombras',
  ingles: 'shadow map',
  variantes: ['shadow map', 'shadow mapping'],
  necesidad:
    'Al colorear un píxel no se sabe si hay algo entre él y la lámpara, porque un sombreador no ve el resto de la escena.',
  definicion:
    'Una imagen con la distancia de la lámpara a lo primero que tiene delante en cada dirección. Si un punto está más lejos que lo apuntado, algo lo tapa.',
  frontera:
    'Cada casilla guarda una sola distancia para un trozo entero de suelo, y casi todos sus defectos salen de ahí.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'bufer-de-profundidad',
      vinculo: 'es-un',
      explicacion: 'Es el mismo, visto desde la lámpara.',
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 35, pp. 283-285' }],
});
