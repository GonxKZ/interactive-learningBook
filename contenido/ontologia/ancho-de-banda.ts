import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ancho-de-banda',
  nombre: 'ancho de banda',
  ingles: 'bandwidth',
  variantes: ['anchos de banda', 'bandwidth'],
  necesidad:
    'Decir que una memoria es rápida no aclara si contesta pronto o si entrega mucho. Un programa que salta y otro que recorre necesitan cosas distintas de ella.',
  definicion:
    'Cuántos datos puede entregar un camino por unidad de tiempo cuando se le piden muchos. En una memoria se da en gigabytes por segundo.',
  frontera:
    'El que figura en la publicidad es el máximo teórico, viajes por segundo multiplicados por bytes en cada viaje. Un programa se queda por debajo, porque hay ratos en los que se abren filas, se refresca o no hay nada pedido.',
  falsosAmigos: [
    {
      palabra: 'bandwidth',
      idioma: 'en',
      aclaracion:
        'En electrónica y en radio es un margen de frecuencias, en hercios. Los informáticos tomaron la palabra para la cantidad de datos por segundo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'latencia',
      vinculo: 'se-distingue-de',
      explicacion:
        'La latencia es lo que espera uno. Se puede multiplicar el ancho de banda por dieciséis y dejarla como estaba, que es lo que le ha pasado a la DRAM.',
    },
    {
      termino: 'caudal',
      vinculo: 'es-un',
      explicacion: 'Es el caudal de un camino por el que pasan datos, y normalmente se habla de su límite.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: '§2.2, pp. 8-9' },
    { recurso: 'chang-mutlu-2016-dram-latency', lugar: '§1, p. 1' },
  ],
});
