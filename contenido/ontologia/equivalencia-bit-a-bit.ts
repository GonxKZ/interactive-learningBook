import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'equivalencia-bit-a-bit',
  nombre: 'equivalencia bit a bit',
  ingles: 'bitwise equivalence',
  variantes: ['los mismos bits', 'iguales bit a bit', 'bit-for-bit'],
  necesidad:
    'Una versión más rápida da casi lo mismo que la de siempre, y no hay manera de saber si ese casi es un redondeo o un error.',
  definicion:
    'Relación entre dos programas que, con los mismos datos, dan resultados con todos los bits iguales. Para tenerla con números de coma flotante hacen falta las mismas operaciones en el mismo orden.',
  frontera:
    'Dos programas correctos pueden no tenerla, si suman en distinto orden. Entonces se comparan con una cota de error. Y tenerla no dice que sean correctos, solo que se equivocan igual.',
  falsosAmigos: [
    {
      palabra: '`==`',
      idioma: 'es',
      aclaracion:
        'Entre números de coma flotante, +0 y −0 son iguales con `==` y tienen bits distintos. Con un NaN pasa al revés, que no es igual ni a sí mismo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'reproducibilidad-numerica',
      vinculo: 'se-distingue-de',
      explicacion:
        'La reproducibilidad es de un programa consigo mismo, cada vez que se ejecuta. La equivalencia es entre dos programas.',
    },
    {
      termino: 'cota-de-error',
      vinculo: 'alternativa-a',
      explicacion: 'Lo que se usa cuando los bits no pueden ser los mismos.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2025-gcc-optimize-strict-aliasing', lugar: '«-ffp-contract»' },
    { recurso: 'dive-into-systems-2020-c4-floating-point', lugar: '§4.8.1, «Fixed-Point Representation»' },
  ],
});
