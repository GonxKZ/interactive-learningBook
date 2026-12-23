import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'csr',
  nombre: 'CSR',
  ingles: 'compressed sparse row',
  variantes: ['compressed sparse row', 'filas comprimidas', 'formato CSR'],
  necesidad:
    'Con un vector por vértice hay millones de trozos de memoria sueltos, y cada uno gasta más en la dirección, el tamaño y lo que reserva de más que en los propios vecinos.',
  definicion:
    'Un grafo guardado en dos arrays. En uno están los vecinos de todos, seguidos, y en el otro, dónde empiezan los de cada uno.',
  frontera:
    'Se lee muy bien y se modifica muy mal. Para añadir una arista hay que mover todo lo que va detrás.',
  falsosAmigos: [
    {
      palabra: 'matriz dispersa',
      idioma: 'es',
      aclaracion: 'CSR viene de ahí. Cada fila es un vértice, y los números que no son cero, sus vecinos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'lista-de-adyacencia',
      vinculo: 'alternativa-a',
      explicacion: 'Lo mismo con un trozo de memoria por vértice.',
    },
    {
      termino: 'array',
      vinculo: 'se-implementa-con',
      explicacion: 'Son dos.',
    },
  ],
  citas: [
    {
      recurso: 'mit-6172-2018-lec22',
      lugar: 'p. 15 a 17',
    },
  ],
});
