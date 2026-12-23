import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'swar',
  nombre: 'SWAR',
  ingles: 'SIMD within a register',
  variantes: ['vectores dentro de un registro'],
  necesidad: 'Mirar un texto byte a byte desperdicia un registro en el que caben ocho.',
  definicion:
    'Tratar un registro corriente como si fuera varios datos pequeños puestos en fila, y operar con todos a la vez con sumas, restas y operaciones de bits.',
  frontera:
    'Los datos no están separados, y un acarreo puede pasar de uno al siguiente. En las instrucciones vectoriales eso no ocurre.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'mascara-de-bits',
      vinculo: 'se-implementa-con',
      explicacion: 'El resultado es un número con un bit por cada dato que cumple.',
    },
  ],
  citas: [{ recurso: 'agner-2025-optimizing-asm', lugar: 'p. 131' }],
});
