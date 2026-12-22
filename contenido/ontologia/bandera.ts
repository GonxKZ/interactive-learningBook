import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'bandera',
  nombre: 'bandera',
  ingles: 'condition code',
  variantes: ['banderas', 'flag', 'flags', 'código de condición', 'códigos de condición'],
  necesidad:
    'Después de una cuenta hay preguntas que el resultado solo no contesta, como si se ha perdido un acarreo o si la cuenta con signo no cabía. Alguien tiene que apuntarlo antes de que esos hilos cambien.',
  definicion:
    'Bit que una ALU produce junto a cada resultado y que dice algo de él: si es cero, si es negativo, si ha salido un acarreo o si la cuenta con signo no cabía.',
  frontera:
    'Cada procesador decide qué banderas tiene, qué instrucciones las cambian y qué quiere decir cada una. La del acarreo en una resta, por ejemplo, vale lo contrario en x86 que en Arm. Y hay procesadores, como los RISC-V, que no guardan ninguna.',
  falsosAmigos: [
    {
      palabra: 'variable bandera',
      idioma: 'es',
      aclaracion:
        'En un programa se llama bandera a una variable que solo se usa para recordar un sí o un no. La idea se parece, pero esa la escribe el programa.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'alu',
      vinculo: 'presupone',
      explicacion:
        'Las saca de cada resultado. La de cero llega un poco después que él, porque necesita todas las cifras.',
    },
    {
      termino: 'desbordamiento-aritmetico',
      vinculo: 'se-distingue-de',
      explicacion:
        'El desbordamiento es lo que le pasa a la cuenta. La bandera es el bit que lo anuncia, y si nadie la mira no sirve de nada.',
    },
  ],
  citas: [
    { recurso: 'dive-into-systems-2020-c5-cpu', lugar: '§5.5.1' },
    { recurso: 'valvano-2014-ebook-c04-digital-logic', lugar: '§4.4' },
    {
      recurso: 'riscv-2026-isa-spec',
      lugar: '§2.1.5, comparación con las arquitecturas que usan códigos de condición',
    },
  ],
});
