import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'dram',
  nombre: 'DRAM',
  ingles: 'dynamic random access memory',
  variantes: ['DRAM', 'memoria dinámica de acceso aleatorio'],
  necesidad:
    'Una celda de seis transistores por bit es demasiado cara para guardar gigabytes. Hacía falta una memoria mucho más densa, aunque fuera más lenta.',
  definicion:
    'Memoria que guarda cada bit como carga en un condensador, al que se llega a través de un transistor. Al leerlo pierde su valor y hay que volver a escribirlo, y con el tiempo se descarga solo, así que se repasa cada pocos milisegundos.',
  frontera:
    'Casi todos los ordenadores la usan como memoria principal, pero son dos cosas distintas. La memoria principal es un papel que se cumple, y la DRAM, una manera de fabricarla. Hay DRAM en las tarjetas gráficas, y hay microcontroladores cuya memoria principal es SRAM.',
  falsosAmigos: [
    {
      palabra: 'dinámica',
      idioma: 'es',
      aclaracion:
        'No tiene que ver con la memoria dinámica de un programa, la que se pide con `malloc`. Aquí quiere decir que la carga no se está quieta.',
    },
    {
      palabra: 'random',
      idioma: 'en',
      aclaracion:
        'Acceso aleatorio quiere decir que se puede pedir cualquier dirección sin pasar por las anteriores. No quiere decir que todas cuesten lo mismo. En una DRAM, la fila abierta sale mucho más barata.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'celda-sram',
      vinculo: 'se-distingue-de',
      explicacion:
        'La SRAM sostiene el bit con un circuito que recibe corriente. Es más rápida, ocupa mucho más y no hace falta repasarla.',
    },
    {
      termino: 'celda-dram',
      vinculo: 'se-implementa-con',
      explicacion: 'Un chip son miles de millones de esas celdas en filas y columnas.',
    },
  ],
  citas: [
    { recurso: 'drepper-2007-memory', lugar: '§2.1.2, pp. 5-6' },
    { recurso: 'cmu-15213-2015-11-memory-hierarchy', lugar: 'diapositivas 3 y 4' },
  ],
});
