import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'pseudoinstruccion',
  nombre: 'pseudoinstrucción',
  ingles: 'pseudoinstruction',
  variantes: ['pseudoinstrucciones'],
  necesidad:
    'RISC-V no tiene una instrucción para copiar un registro, y escribir `addi a0, a1, 0` cada vez cansa y despista.',
  definicion:
    'Nombre que el [[ensamblador]] acepta como si fuera una [[instruccion|instrucción]] y cambia por una o varias que sí existen.',
  frontera:
    'No llega al código máquina, y por eso no ocupa un código de operación. Los desensambladores suelen volver a escribirla al leer los bytes. Con `-M no-aliases`, `objdump` enseña la instrucción que hay.',
  falsosAmigos: [
    {
      palabra: 'microoperación',
      idioma: 'es',
      aclaracion:
        'La microoperación la fabrica el procesador al ejecutar. La pseudoinstrucción la deshace el ensamblador al traducir.',
    },
  ],
  lenguajes: null,
  vecinos: [
    { termino: 'ensamblador', vinculo: 'parte-de', explicacion: 'Es cosa del programa que ensambla.' },
    {
      termino: 'microoperacion',
      vinculo: 'se-distingue-de',
      explicacion: 'Una existe solo en el texto y la otra solo dentro del procesador.',
    },
  ],
  citas: [{ recurso: 'riscv-2025-asm-manual', lugar: 'cap. 29, tabla 5' }],
});
