import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alfa-premultiplicado',
  nombre: 'alfa premultiplicado',
  ingles: 'premultiplied alpha',
  variantes: ['premultiplied alpha', 'color premultiplicado', 'premultiplicado'],
  necesidad: 'Al reducir una imagen con bordes transparentes sale un cerco oscuro alrededor de la figura.',
  definicion:
    'Guardar el color ya multiplicado por su alfa. Medio píxel de rojo se escribe (0,5, 0, 0, 0,5) y no (1, 0, 0, 0,5).',
  frontera:
    'Para recuperar el color hay que dividir entre el alfa, y con alfas pequeños quedan pocas cifras. Mientras solo se mezcle no hace falta.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    { termino: 'canal-alfa', vinculo: 'presupone', explicacion: 'Sin alfa no hay por qué multiplicar.' },
  ],
  citas: [
    { recurso: '15_pap_1984_porter_duff_compositing_digital_images', lugar: '§ 2, p. 254, y § 4.3, p. 256' },
  ],
});
