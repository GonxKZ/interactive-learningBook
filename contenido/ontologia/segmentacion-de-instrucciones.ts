import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'segmentacion-de-instrucciones',
  nombre: 'segmentación del cauce',
  ingles: 'pipelining',
  variantes: ['pipelining', 'pipeline', 'instruction pipelining'],
  necesidad:
    'Si un procesador no empieza una instrucción hasta que acaba la anterior, en cada momento trabaja una de sus partes y las demás esperan. Hacía falta un nombre para la manera de tenerlas ocupadas a todas.',
  definicion:
    'Forma de ejecutar instrucciones que divide el trabajo de cada una en [[etapa-de-segmentacion|etapas]] y solapa las de varias instrucciones, de manera que en cada ciclo cada etapa trabaja para una distinta. La fila de etapas se llama cauce.',
  frontera:
    'No acelera ninguna instrucción suelta, que tarda lo mismo o algo más. Acelera el conjunto, y solo mientras no haya que parar. Con riesgos de datos, de control o estructurales entran burbujas y sale menos de una instrucción por ciclo.',
  falsosAmigos: [
    {
      palabra: 'segmentación',
      idioma: 'es',
      aclaracion:
        'En memoria es otra cosa. Dividir la memoria de un programa en segmentos con su principio y su tamaño no tiene que ver con las etapas de un procesador.',
    },
    {
      palabra: 'pipeline',
      idioma: 'en',
      aclaracion:
        'También se llama así a cualquier cadena de programas en la que la salida de uno es la entrada del siguiente, como las tuberías de una terminal, y a los pasos con los que una tarjeta gráfica dibuja una imagen.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'etapa-de-segmentacion',
      vinculo: 'se-implementa-con',
      explicacion: 'El trabajo se reparte entre las etapas, separadas por registros.',
    },
    {
      termino: 'caudal',
      vinculo: 'presupone',
      explicacion: 'Lo que mejora es el caudal. La latencia se queda igual o empeora un poco.',
    },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-pipelining', lugar: '§5.7' },
    { recurso: '02-bakhvalov-2024-perf-book-2ed', lugar: '§3.2, p. 39' },
  ],
});
