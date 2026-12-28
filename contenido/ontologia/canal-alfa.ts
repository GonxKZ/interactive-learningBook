import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'canal-alfa',
  nombre: 'canal alfa',
  ingles: 'alpha channel',
  variantes: ['alpha channel', 'alfa', 'RGBA'],
  necesidad: 'El borde de una figura tapa medio píxel, y con un color no hay manera de decirlo.',
  definicion:
    'Un cuarto número en cada píxel, además del rojo, el verde y el azul. Dice qué parte del píxel tapa lo dibujado, de 0 a 1.',
  frontera:
    'Sirve para dos cosas que se calculan igual, un objeto opaco que tapa medio píxel y un cristal que lo tapa entero y deja pasar la mitad de la luz.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'alfa-premultiplicado',
      vinculo: 'se-distingue-de',
      explicacion: 'Es una manera de guardar los otros tres números cuando hay alfa.',
    },
  ],
  citas: [{ recurso: '15_pap_1984_porter_duff_compositing_digital_images', lugar: '§ 2, p. 254' }],
});
