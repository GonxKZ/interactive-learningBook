import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'seleccion-de-instrucciones',
  nombre: 'selección de instrucciones',
  ingles: 'instruction selection',
  variantes: ['instruction selector', 'selector de instrucciones'],
  necesidad:
    'La representación intermedia de un compilador tiene unas pocas operaciones sencillas. Un procesador tiene cientos de instrucciones, y algunas hacen de una vez lo que allí son tres operaciones.',
  definicion:
    'La parte de un [[compilador]] que decide con qué [[instruccion|instrucciones]] del procesador se hace cada operación del programa. Suele verse como cubrir un árbol con piezas, donde cada pieza es una instrucción y tapa las operaciones que esa instrucción hace.',
  frontera:
    'No decide en qué registro va cada valor. Las instrucciones que elige llevan todavía nombres inventados, y se reparten después. Tampoco cambia lo que hay que calcular. Que `a * 8` se haga con un desplazamiento es asunto suyo, y que no se calcule dos veces, de quien optimiza.',
  falsosAmigos: [],
  lenguajes: null,
  vecinos: [
    {
      termino: 'modo-de-direccionamiento',
      vinculo: 'presupone',
      explicacion: 'Es lo que permite que una sola instrucción tape una carga y las sumas de su dirección.',
    },
    {
      termino: 'asignacion-de-registros',
      vinculo: 'se-distingue-de',
      explicacion: 'Una elige las instrucciones y la otra pone nombre de registro a sus operandos.',
    },
  ],
  citas: [
    { recurso: '06-2026-llvm-target-independent-code-generator', lugar: '«Instruction Selection»' },
    { recurso: '06-2014-cmu-15411-pfenning-02-instruction-selection', lugar: '§4, p. L2.2 y L2.3' },
    { recurso: '06-1992-fraser-hanson-proebsting-iburg-code-generator', lugar: 'p. 1' },
  ],
});
