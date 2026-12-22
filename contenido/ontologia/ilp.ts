import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'ilp',
  nombre: 'paralelismo entre instrucciones',
  ingles: 'instruction-level parallelism',
  variantes: ['ILP', 'instruction-level parallelism'],
  necesidad:
    'Dos programas con las mismas instrucciones pueden tardar tiempos muy distintos en el mismo núcleo, y hace falta un nombre para lo que uno tiene y al otro le falta.',
  definicion:
    'Cantidad de instrucciones de un programa que se podrían ejecutar a la vez porque ninguna necesita el resultado de otra.',
  frontera:
    'Es una propiedad del programa y de los datos con los que se ejecuta. Cuánto se aprovecha depende del núcleo, que solo puede buscarlo dentro de su ventana y con las unidades que tiene.',
  falsosAmigos: [
    {
      palabra: 'paralelismo',
      idioma: 'es',
      aclaracion:
        'A secas suele referirse a varios hilos o varios procesadores. Este se da dentro de un solo hilo, y el programa no lo pide.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'dependencia-verdadera',
      vinculo: 'presupone',
      explicacion: 'Son las dependencias verdaderas las que lo limitan.',
    },
    {
      termino: 'ipc',
      vinculo: 'se-distingue-de',
      explicacion:
        'El IPC es lo que se consigue en un núcleo concreto. El paralelismo entre instrucciones es lo que había para conseguir.',
    },
  ],
  citas: [
    { recurso: 'cmu-15213-2015-10-optimization', lugar: 'diap. 29' },
    { recurso: 'travisdowns-2019-speed-limits', lugar: '«The Limits»' },
  ],
});
