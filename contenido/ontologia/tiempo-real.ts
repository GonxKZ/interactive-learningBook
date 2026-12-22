import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tiempo-real',
  nombre: 'tiempo real',
  ingles: 'real time',
  variantes: ['sistema de tiempo real', 'sistemas de tiempo real', 'hard real-time', 'soft real-time'],
  necesidad:
    'Un airbag que calcula bien cuándo inflarse y lo decide medio segundo tarde ha fallado, aunque el cálculo sea perfecto. Para hablar de programas así hace falta una palabra que meta el momento dentro de lo que se pide.',
  definicion:
    'Condición de un sistema en el que la corrección de un resultado depende también de cuándo se entrega. Cada trabajo tiene un plazo. Si incumplirlo es un fallo, el tiempo real es estricto. Si el resultado solo vale menos cuanto más tarde llega, es blando.',
  frontera:
    'No dice nada de velocidad. Un sistema que contesta en un segundo es de tiempo real si su plazo era de dos, y uno que contesta casi siempre en un milisegundo no lo es si nadie puede decir cuánto tarda en el peor caso. Algunos autores ponen entre los dos un tercero, el firme, en el que un resultado tardío ya no sirve pero tampoco hace daño. Las tres obras citadas aquí solo distinguen dos.',
  falsosAmigos: [
    {
      palabra: 'en tiempo real',
      idioma: 'es',
      aclaracion:
        'En la conversación quiere decir «al momento» o «en directo». Un marcador que se actualiza en directo puede retrasarse unos segundos sin que nadie lo llame fallo.',
    },
    {
      palabra: 'real time',
      idioma: 'en',
      aclaracion:
        'La orden `time` escribe una línea `real` con el tiempo que ha pasado en el reloj de la pared, por contraste con el tiempo de procesador. No tiene que ver con plazos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'plazo',
      vinculo: 'presupone',
      explicacion: 'Sin un plazo escrito no se puede decir si algo ha llegado tarde.',
    },
    {
      termino: 'rtos',
      vinculo: 'se-distingue-de',
      explicacion:
        'El RTOS es una pieza con la que se construyen estos sistemas. Se puede hacer uno sin él, y usarlo no lo convierte en uno.',
    },
    {
      termino: 'wcet',
      vinculo: 'presupone',
      explicacion:
        'Para prometer que un trabajo llegará siempre hay que saber cuánto dura cuando peor se le da.',
    },
  ],
  citas: [
    { recurso: 'liu-layland-1973-hard-real-time', lugar: '§2, p. 47 de la revista (2 del PDF)' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§12.1.2, p. 343 del PDF' },
    { recurso: 'barry-2024-mastering-freertos', lugar: '§1.1, p. 19' },
  ],
});
