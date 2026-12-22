import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'camino-de-datos',
  nombre: 'camino de datos',
  ingles: 'datapath',
  variantes: ['caminos de datos', 'datapath', 'data path'],
  necesidad:
    'Dentro de un procesador hay dos clases de circuitos, los que llevan y transforman los números y los que deciden qué se hace con ellos. Para entenderlo conviene mirarlos por separado.',
  definicion:
    'Los registros, los multiplexores, la ALU y los cables por los que pasan los datos en un procesador. La unidad de control lo gobierna y no forma parte de él.',
  frontera:
    'La separación es una manera de ordenar el dibujo. La bandera de cero sale del camino de datos y entra en el control, y las órdenes que lee el control han llegado por el camino de datos.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro',
      vinculo: 'se-implementa-con',
      explicacion: 'Guarda los datos entre un ciclo y el siguiente.',
    },
    {
      termino: 'multiplexor',
      vinculo: 'se-implementa-con',
      explicacion: 'Elige de dónde sale lo que copia cada registro.',
    },
    { termino: 'alu', vinculo: 'se-implementa-con', explicacion: 'Es donde los datos se transforman.' },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.3' },
    { recurso: 'von-neumann-1945-edvac', lugar: '§2.2 y §2.3, p. 1 y 2' },
  ],
});
