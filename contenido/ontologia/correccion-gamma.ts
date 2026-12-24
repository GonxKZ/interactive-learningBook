import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'correccion-gamma',
  nombre: 'corrección gamma',
  ingles: 'gamma correction',
  variantes: ['gamma correction', 'gamma', 'sRGB', 'codificación sRGB'],
  necesidad:
    'Un sensor cuenta luz y una pantalla espera otra cosa. Si se le da la cuenta tal cual, la imagen sale oscura y los colores, raros.',
  definicion:
    'Pasar cada cantidad de luz por una curva antes de guardarla con ocho bits, para que haya más números en lo oscuro, donde el ojo distingue más. La pantalla hace lo contrario.',
  frontera:
    'La curva es la última cuenta. Las sumas y las mezclas se hacen antes, con la luz sin tocar. La de sRGB se parece a elevar a 1/2,2, y no es eso.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'alto-rango-dinamico',
      vinculo: 'se-distingue-de',
      explicacion: 'Allí se decide qué luz cabe en la pantalla. Aquí, con qué número se escribe la que cabe.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 34, pp. 277-279' },
    { recurso: '15_pap_2014_lagarde_de_rousiers_moving_frostbite_to_pbr_v3', lugar: '§ 5.1.5' },
  ],
});
