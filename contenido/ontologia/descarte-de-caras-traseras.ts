import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'descarte-de-caras-traseras',
  nombre: 'descarte de caras traseras',
  ingles: 'back-face culling',
  variantes: ['back-face culling', 'face culling', 'caras traseras'],
  necesidad:
    'De un objeto cerrado nunca se ve la mitad, la que mira hacia el otro lado, y se está dibujando igual.',
  definicion:
    'Tirar los triángulos que dan la espalda a la cámara antes de rasterizarlos. Se sabe por el orden en que quedan sus tres vértices en la pantalla.',
  frontera: 'Solo vale si el objeto es cerrado y opaco. A una hoja de papel se le ven las dos caras.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'frustum-de-vision',
      vinculo: 'se-distingue-de',
      explicacion:
        'Con la pirámide se quita lo que no cabe en la imagen. Esto quita la mitad de lo que sí cabe.',
    },
  ],
  citas: [{ recurso: '15_lib_2020_de_vries_learnopengl_complete_book', lugar: 'cap. 25, pp. 196 y 197' }],
});
