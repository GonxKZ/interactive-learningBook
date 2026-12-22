import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'palabra',
  nombre: 'palabra',
  ingles: 'word',
  variantes: ['palabra de la máquina', 'machine word'],
  necesidad:
    'Una máquina no suma los números de bit en bit ni acepta números de cualquier largo. Hay que poder nombrar el tamaño con el que trabaja de una vez, porque de él dependen cuánto cabe en una cuenta y cuántas direcciones se pueden escribir.',
  definicion:
    'El grupo de [[bit|bits]] con el que una máquina trabaja de una vez, que es lo que cabe en uno de sus registros. En un ordenador de hoy suelen ser 64.',
  frontera:
    'Un procesador de 64 bits tiene también instrucciones para números de 8, 16 y 32, y registros mucho más anchos para operar con varios a la vez. Hablar de su palabra es hablar de sus registros corrientes.',
  falsosAmigos: [
    {
      palabra: 'word',
      idioma: 'en',
      aclaracion:
        'En los manuales es el nombre de un tamaño fijo, y cada fabricante usa el suyo. Para Intel son 16 bits y para RISC-V, 32, también en los procesadores de 64.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'palabra-ram',
      vinculo: 'presupone',
      explicacion: 'El modelo supone que una operación con números de una palabra cuesta uno.',
    },
    {
      termino: 'byte',
      vinculo: 'se-distingue-de',
      explicacion: 'El byte es lo mínimo que tiene dirección. La palabra es lo que se opera de una vez.',
    },
  ],
  citas: [
    { recurso: '05-1975-ritchie-c-reference-manual', lugar: 'apéndice 2, B.3' },
    { recurso: '05-1993-ritchie-hopl2-development-of-c-language-pdf', lugar: 'pág. 2' },
    { recurso: 'intel-2026-sdm-vol1', lugar: '§4.1' },
    { recurso: 'riscv-2026-isa-spec', lugar: '§1.4' },
  ],
});
