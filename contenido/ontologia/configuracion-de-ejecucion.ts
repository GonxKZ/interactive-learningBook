import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'configuracion-de-ejecucion',
  nombre: 'configuración de ejecución',
  ingles: 'execution configuration',
  variantes: ['triple chevron'],
  necesidad: 'El kernel dice qué hace un hilo. Falta decir cuántos hay y cómo se agrupan.',
  definicion:
    'Lo que se escribe entre `<<<` y `>>>` al lanzar. Lleva los bloques, los hilos de cada bloque y, si hace falta, los bytes de memoria compartida y el stream.',
  frontera:
    'Un mismo kernel se puede lanzar con muchas distintas. Si no vale, el kernel no se ejecuta y el lanzamiento no lo dice. Hay que preguntarlo.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'kernel',
      vinculo: 'se-distingue-de',
      explicacion: 'El kernel está escrito una vez, y esto se elige en cada lanzamiento.',
    },
    {
      termino: 'rejilla',
      vinculo: 'presupone',
      explicacion: 'Lo primero que lleva es el tamaño de la rejilla.',
    },
  ],
  citas: [{ recurso: '17-2026-nvidia-cuda-programming-guide-13-5', lugar: '§2.1.2.2' }],
});
