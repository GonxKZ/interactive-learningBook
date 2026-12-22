import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'operando',
  nombre: 'operando',
  ingles: 'operand',
  variantes: ['operandos'],
  necesidad: '«Suma» no basta como orden. Hay que decir qué se suma y dónde queda el resultado.',
  definicion:
    'Cada uno de los datos con los que trabaja una [[instruccion|instrucción]]: un número escrito en ella, un [[registro]] o un sitio de la memoria.',
  frontera:
    'El orden no es el mismo en todas partes. En la sintaxis de AT&T el destino va el último, y en la de Intel, en AArch64 y en RISC-V, el primero. Y hay operandos que no se escriben: `mulq` usa `rax` y `rdx` sin nombrarlos.',
  falsosAmigos: [
    {
      palabra: 'operador',
      idioma: 'es',
      aclaracion: 'El operador es la operación, el `+`. Los operandos son los dos números.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modo-de-direccionamiento',
      vinculo: 'presupone',
      explicacion: 'Si el operando está en la memoria, dice cómo se calcula su dirección.',
    },
    {
      termino: 'expresion',
      vinculo: 'se-distingue-de',
      explicacion:
        'En C, los operandos de un operador pueden ser expresiones enteras. En una instrucción, no.',
    },
  ],
  citas: [{ recurso: 'cmu-15213-2015-05-machine-basics', lugar: 'diapositiva 25' }],
});
