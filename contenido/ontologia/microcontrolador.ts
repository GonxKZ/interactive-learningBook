import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'microcontrolador',
  nombre: 'microcontrolador',
  ingles: 'microcontroller',
  variantes: ['microcontroladores', 'microcontroller', 'MCU'],
  necesidad:
    'Una lavadora o un marcapasos no pueden llevar dentro una placa con procesador, módulos de memoria y disco. Necesitan que todo eso, en pequeño, sea una sola pieza barata.',
  definicion:
    'Chip que lleva dentro un ordenador completo: un procesador, memoria para el programa, memoria para las variables y circuitos de entrada y salida.',
  frontera:
    'La línea con los procesadores grandes es borrosa. Hay microcontroladores con caché, con varios núcleos y con memoria por fuera, y chips de teléfono que también lo llevan casi todo dentro. Lo que suele separarlos es que el microcontrolador no tiene MMU y ejecuta un solo programa.',
  falsosAmigos: [
    {
      palabra: 'microprocesador',
      idioma: 'es',
      aclaracion:
        'Es solo el procesador, sin la memoria ni la entrada y salida. Un Cortex-M4 es un procesador, y un STM32F429, el microcontrolador que lo lleva dentro.',
    },
    {
      palabra: 'controlador',
      idioma: 'es',
      aclaracion:
        'En un sistema operativo, el controlador (*driver*) es el programa que sabe manejar un dispositivo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'memoria-flash',
      vinculo: 'se-implementa-con',
      explicacion: 'En casi todos los de hoy, el programa está grabado en una flash dentro del propio chip.',
    },
    {
      termino: 'nucleo-de-procesador',
      vinculo: 'se-distingue-de',
      explicacion:
        'El núcleo ejecuta las instrucciones. El microcontrolador es ese núcleo con la memoria y los periféricos que le ha añadido el fabricante.',
    },
  ],
  citas: [
    { recurso: 'valvano-2014-ebook-c02-fundamental-concepts', lugar: '§2.3' },
    { recurso: 'lee-seshia-2025-embedded-systems-2ed', lugar: '§8.1.1, p. 208' },
  ],
});
