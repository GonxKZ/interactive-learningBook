import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'programacion-por-teselas',
  nombre: 'programación por teselas',
  ingles: 'tile-based programming',
  variantes: ['programar por teselas', 'tile programming'],
  necesidad:
    'En CUDA hay que escribir lo que hace cada hilo. Los kernels rápidos se organizan en teselas, así que buena parte del código es repartir cada una entre los hilos.',
  definicion:
    'Manera de escribir un kernel en la que se dice qué se hace con cada tesela entera, y una biblioteca o un compilador se encarga de qué parte lleva cada hilo.',
  frontera:
    'No elige el tamaño de las teselas ni el orden en que se hacen. Eso lo sigue decidiendo quien escribe el kernel, o un ajuste automático.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'teselado',
      vinculo: 'presupone',
      explicacion:
        'El teselado parte el trabajo. Esto es una forma de escribir programas que ya están partidos.',
    },
    {
      termino: 'triton',
      vinculo: 'se-implementa-con',
      explicacion: 'Un lenguaje en el que todo el kernel se escribe así.',
    },
  ],
  citas: [
    { recurso: '17-2019-tillet-kung-cox-triton-mapl', lugar: 'págs. 1 a 4' },
    { recurso: '17-2024-spector-thunderkittens-stanford', lugar: 'págs. 1 y 2' },
  ],
});
