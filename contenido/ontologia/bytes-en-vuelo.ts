import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bytes-en-vuelo',
  nombre: 'bytes en vuelo',
  ingles: 'bytes in flight',
  variantes: ['datos en vuelo', 'lecturas en vuelo'],
  necesidad:
    'Una memoria puede dar cientos de gigabytes por segundo y tardar cientos de nanosegundos en contestar a cada petición. Para que no pare, hay que haber pedido lo siguiente mucho antes de recibir lo anterior.',
  definicion:
    'Los bytes que se han pedido a la memoria y todavía no han llegado. Para que la memoria trabaje sin parar hacen falta tantos como resulta de multiplicar su [[latencia]] por su [[caudal]].',
  frontera:
    'Con más de los necesarios no va más deprisa. Las peticiones esperan en una cola y cada una tarda más.',
  falsosAmigos: [
    {
      palabra: 'fotograma en vuelo',
      idioma: 'es',
      aclaracion:
        'En una API gráfica es un fotograma que la CPU ya ha mandado y la GPU no ha acabado. También es trabajo pedido y sin recibir, pero se cuentan fotogramas enteros.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'presupone',
      explicacion: 'Cuanto más tarda en contestar la memoria, más hay que tener pedido.',
    },
    {
      termino: 'ocupacion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Muchos warps que piden poco y pocos warps que piden mucho pueden tener los mismos bytes en vuelo.',
    },
  ],
  citas: [{ recurso: '17-2010-volkov-lower-occupancy', lugar: 'págs. 28 y 29' }],
});
