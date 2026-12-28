import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'g-buffer',
  nombre: 'G-búfer',
  ingles: 'G-buffer',
  variantes: ['G-buffer', 'geometry buffer'],
  necesidad:
    'Para dar luz a un píxel más tarde hay que haber apuntado dónde está, hacia dónde mira y de qué está hecho.',
  definicion:
    'Un juego de imágenes del tamaño de la pantalla con los datos de la superficie que se ve en cada píxel. Suelen ser la normal, el color, la rugosidad y la distancia.',
  frontera:
    'Ocupa entre 16 y 32 bytes por muestra, y lo que cuesta de verdad es moverlos, una vez para escribirlos y otra para leerlos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'sombreado-diferido',
      vinculo: 'parte-de',
      explicacion: 'Lo llena la primera pasada y lo lee la segunda.',
    },
    {
      termino: 'bufer-de-visibilidad',
      vinculo: 'alternativa-a',
      explicacion: 'Apunta qué triángulo es, y lo demás se vuelve a calcular.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 41, p. 351' },
    { recurso: '15_pap_2013_burns_hunt_visibility_buffer_jcgt', lugar: '§ 1' },
  ],
});
