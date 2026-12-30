import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'doble-bufer',
  nombre: 'doble búfer',
  ingles: 'double buffer',
  variantes: ['double buffering', 'cambio de página', 'page flipping'],
  necesidad: 'Quien mira ve los pasos intermedios de un trabajo que solo tiene sentido acabado.',
  definicion:
    'Dos copias de lo mismo. Una se lee y no se toca, en la otra se escribe, y cuando la segunda está entera se intercambian de una vez.',
  frontera:
    'El intercambio tiene que ser indivisible para quien lee. Si se intercambian los papeles sin copiar nada, lo que queda para escribir es lo de hace dos turnos, y hay que contar con ello. No hace más rápido ningún trabajo.',
  falsosAmigos: [
    {
      palabra: 'segundo búfer',
      idioma: 'es',
      aclaracion:
        'Tener dos no basta. Si se cambia de uno a otro mientras la tarjeta va por la mitad de la lectura, la imagen se parte igual.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'desgarro',
      vinculo: 'se-distingue-de',
      explicacion:
        'Es lo que se evita en una pantalla cuando el cambio se hace entre una imagen y la siguiente.',
    },
  ],
  citas: [
    { recurso: '15_lib_2014_nystrom_gpp_double_buffer', lugar: '«The Pattern» y «Design Decisions»' },
    {
      recurso: '15_lib_1997_abrash_graphics_programming_black_book_complete',
      lugar: 'cap. 23, «Page Flipping»',
    },
  ],
});
