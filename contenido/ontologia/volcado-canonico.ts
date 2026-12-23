import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'volcado-canonico',
  nombre: 'volcado canónico',
  ingles: 'canonical dump',
  variantes: ['volcados canónicos', 'forma canónica del resultado'],
  necesidad:
    'Dos programas guardan las mismas partículas en distinto orden y de distinta manera, y hay que saber si han calculado lo mismo.',
  definicion:
    'Escritura del resultado en la que cada estado tiene un solo texto posible. El orden, el formato de los números y los separadores están fijados, y con comparar los textos, o sus resúmenes, basta.',
  frontera:
    'Solo dice si dos resultados son iguales. Si no lo son, no dice cuánto se parecen ni cuál está mal. Y un número escrito con pocos decimales lo estropea, porque dos distintos pueden quedar iguales.',
  falsosAmigos: [
    {
      palabra: 'volcado de memoria',
      idioma: 'es',
      aclaracion:
        'Es una copia de los bytes de un proceso tal como estaban, con sus direcciones. Dos ejecuciones iguales pueden dar volcados de memoria distintos.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'equivalencia-bit-a-bit',
      vinculo: 'se-distingue-de',
      explicacion: 'El volcado es el texto que se compara. La equivalencia es lo que se quiere comprobar.',
    },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c4-floating-point', lugar: '§4.8.1, «Fixed-Point Representation»' },
  ],
});
