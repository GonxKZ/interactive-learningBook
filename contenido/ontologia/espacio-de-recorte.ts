import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'espacio-de-recorte',
  nombre: 'espacio de recorte',
  ingles: 'clip space',
  variantes: ['clip space', 'coordenadas de recorte', 'clip coordinates'],
  necesidad:
    'Un vértice que está detrás de la cámara sale del revés en mitad de la pantalla si se divide sin mirar.',
  definicion:
    'Las cuatro coordenadas que deja el sombreador de vértices. Un punto cabe en la imagen si su `x`, su `y` y su `z` están entre `-w` y `w`, y con esa comparación se corta lo que sobra.',
  frontera:
    'Todavía no se ha dividido entre `w`. Al hacerlo, lo que cabe queda entre −1 y 1 en los tres ejes.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'frustum-de-vision',
      vinculo: 'se-distingue-de',
      explicacion:
        'Dicen lo mismo en dos sitios. La pirámide está en el mundo, con sus planos inclinados, y al multiplicar por la matriz se convierte en estas comparaciones.',
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 9, p. 84' }],
});
