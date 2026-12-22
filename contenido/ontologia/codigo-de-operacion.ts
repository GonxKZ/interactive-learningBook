import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-de-operacion',
  nombre: 'código de operación',
  ingles: 'opcode',
  variantes: ['códigos de operación', 'opcode', 'opcodes', 'operation code'],
  necesidad:
    'Los circuitos no entienden palabras. Para que la unidad de control sepa que hay que sumar, «sumar» tiene que ser una combinación de bits.',
  definicion: 'Parte de una [[instruccion|instrucción]] que dice qué hay que hacer. El resto dice con qué.',
  frontera:
    'En una máquina sencilla está siempre en el mismo sitio y ocupa siempre lo mismo. En x86-64 mide de uno a tres bytes, puede llevar prefijos delante y a veces termina dentro de otro campo.',
  falsosAmigos: [
    {
      palabra: 'bytecode',
      idioma: 'en',
      aclaracion:
        'Es el conjunto de instrucciones de una máquina virtual, como la de Java o la de Python. Cada una de ellas tiene también su código de operación.',
    },
  ],
  lenguajes: null,
  vecinos: [{ termino: 'instruccion', vinculo: 'parte-de', explicacion: 'Es uno de sus campos.' }],
  citas: [
    { recurso: 'von-neumann-1945-edvac', lugar: '§11.4, p. 24, y tabla de la p. 43' },
    { recurso: 'intel-2025-sdm-vol2a', lugar: '§2.1.2' },
  ],
});
