import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'alto-rango-dinamico',
  nombre: 'alto rango dinámico',
  ingles: 'high dynamic range',
  variantes: ['high dynamic range', 'HDR', 'mapeo de tonos', 'tone mapping'],
  necesidad:
    'Una pared al sol da mil veces más luz que otra dentro de casa. Si se cortan en 1, todo lo que pasa de ahí queda del mismo blanco.',
  definicion:
    'Guardar la luz de la escena con números que pueden pasar de 1, y decidir al final cómo se mete en la pantalla.',
  frontera:
    'Hacen falta más de ocho bits por color. Al final siempre se pierde algo, y lo que se elige es dónde.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'coma-flotante',
      vinculo: 'se-implementa-con',
      explicacion: 'Con dieciséis bits por canal se llega a 65 504, y lo pequeño conserva sus cifras.',
    },
  ],
  citas: [
    { recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 39, pp. 336 y 337' },
    { recurso: '15_pap_2014_lagarde_de_rousiers_moving_frostbite_to_pbr_v3', lugar: '§ 5.2' },
  ],
});
