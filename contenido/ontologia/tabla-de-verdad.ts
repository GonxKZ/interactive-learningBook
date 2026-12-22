import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'tabla-de-verdad',
  nombre: 'tabla de verdad',
  ingles: 'truth table',
  variantes: ['tablas de verdad', 'truth table'],
  necesidad:
    'Para saber si dos circuitos hacen lo mismo hay que poder decir qué hace cada uno sin hablar de cómo está montado.',
  definicion:
    'Lista de todas las combinaciones posibles de las entradas, con el valor que da la función en cada una. Con `n` entradas tiene 2ⁿ filas.',
  frontera:
    'Describe del todo una función, pero solo se puede escribir si las entradas son pocas: una suma de dos números de 32 bits tendría 2⁶⁴ filas. Y no puede describir un circuito que recuerde, porque entonces la misma fila da resultados distintos según lo que haya pasado antes.',
  falsosAmigos: [
    {
      palabra: 'tabla de búsqueda',
      idioma: 'es',
      aclaracion:
        'Una tabla de búsqueda (*lookup table*) está guardada en la memoria y se consulta. La de verdad es una descripción en papel. Se juntan en las FPGA, cuyas piezas básicas guardan una tabla de verdad pequeña y la consultan.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'algebra-de-boole',
      vinculo: 'se-distingue-de',
      explicacion: 'La tabla enseña el resultado y la expresión, una manera de llegar a él.',
    },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-gates', lugar: '§5.3, tablas 1 y 2' },
    { recurso: 'shannon-1938-relay-switching', lugar: 'p. 473, comprobar todos los casos' },
    {
      recurso: '17-2025-stanford-cs149-accelerators-tensor-cores',
      lugar: '«Specifying combinational logic as a LUT»',
    },
  ],
});
