import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'computacion-heterogenea',
  nombre: 'computación heterogénea',
  ingles: 'heterogeneous computing',
  variantes: ['heterogeneous computing', 'computación híbrida'],
  necesidad:
    'Casi todos los programas tienen partes que son una cuenta detrás de otra y partes con millones de cuentas iguales, y no hay un procesador que sea el mejor en las dos.',
  definicion:
    'Repartir un programa entre procesadores de distinta clase, y dar a cada uno la parte que mejor hace.',
  frontera:
    'Repartir cuesta. Hay que llevar los datos y dar las órdenes, y con partes pequeñas se pierde más de lo que se gana.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'computacion-orientada-a-caudal',
      vinculo: 'se-distingue-de',
      explicacion: 'Esa es una clase de procesador. Esto es usar juntas varias.',
    },
  ],
  citas: [
    { recurso: '17-2020-cuda-refresher-origins', lugar: '«Hybrid computing model»' },
    { recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§1.1.2' },
  ],
});
