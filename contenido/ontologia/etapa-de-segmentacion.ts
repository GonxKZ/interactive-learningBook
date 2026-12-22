import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'etapa-de-segmentacion',
  nombre: 'etapa del cauce',
  ingles: 'pipeline stage',
  variantes: ['pipeline stage'],
  necesidad:
    'Para solapar instrucciones hay que decir en qué partes se divide el trabajo de cada una y qué parte del procesador se encarga de cada trozo.',
  definicion:
    'Cada una de las partes en que se divide la ejecución de una instrucción en un procesador con [[segmentacion-de-instrucciones|segmentación del cauce]]. Hace su trabajo en un ciclo y deja el resultado en un registro para la etapa siguiente.',
  frontera:
    'Las cinco etapas de los libros son un modelo. Hay procesadores con tres y con más de veinte, y en los que ejecutan fuera de orden una instrucción puede quedarse esperando entre dos etapas durante cientos de ciclos.',
  falsosAmigos: [
    {
      palabra: 'fase',
      idioma: 'es',
      aclaracion:
        'Se usan como sinónimos en muchos textos. En este libro, etapa es la parte del cauce, y ninguna de las etapas dura más de un ciclo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'segmentacion-de-instrucciones',
      vinculo: 'parte-de',
      explicacion: 'El cauce es la fila de todas las etapas.',
    },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 39' },
  ],
});
