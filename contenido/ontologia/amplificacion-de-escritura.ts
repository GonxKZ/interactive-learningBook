import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'amplificacion-de-escritura',
  nombre: 'amplificación de escritura',
  ingles: 'write amplification',
  variantes: ['write amplification'],
  necesidad:
    'Dos motores que guardan los mismos datos pueden escribir en el disco cantidades muy distintas, y eso decide cuántas filas aguantan por segundo y cuánto dura un SSD.',
  definicion:
    'Bytes que se escriben en el disco por cada byte que se pidió guardar. Si vale 7, un gigabyte de datos nuevos cuesta siete de escritura.',
  frontera:
    'Depende de la carga y de lo que se cuente. Hay que decir si entra el registro, y un SSD añade la suya por dentro, porque también mueve páginas al recoger bloques.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'compactacion-de-sstables',
      vinculo: 'presupone',
      explicacion: 'En un árbol LSM sale casi toda de volver a escribir las mismas entradas al fundir.',
    },
    {
      termino: 'arbol-b',
      vinculo: 'presupone',
      explicacion: 'En un árbol B sale de escribir una página entera por una sola fila.',
    },
  ],
  citas: [{ recurso: 'arxiv-2019-luo-carey-lsm-survey', lugar: '§2.3, p. 6' }],
});
