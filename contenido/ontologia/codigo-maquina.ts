import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'codigo-maquina',
  nombre: 'código máquina',
  ingles: 'machine code',
  variantes: ['machine code'],
  necesidad:
    'El procesador no lee C ni ningún otro lenguaje escrito por personas. Hay que poder hablar de lo que sí lee.',
  definicion:
    'Los bytes que un procesador ejecuta: instrucciones codificadas como números y guardadas en la memoria. Qué hace cada una lo dice la [[isa|ISA]] para la que se generaron.',
  frontera:
    'Los bytes no llevan escrito de qué ISA son ni dónde empieza cada instrucción. Los mismos cuatro bytes pueden ser una instrucción en x86-64, dos en RISC-V y ninguna en AArch64.',
  falsosAmigos: [
    {
      palabra: 'bytecode',
      idioma: 'en',
      aclaracion:
        'Son instrucciones para una máquina que no existe en silicio, como la de Java o la de Python. Las ejecuta un programa, que las interpreta o las traduce a código máquina.',
    },
    {
      palabra: 'binario',
      idioma: 'es',
      aclaracion:
        'Se llama así a cualquier archivo que no es texto. Un ejecutable contiene código máquina y muchas cosas más.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'ensamblador',
      vinculo: 'se-distingue-de',
      explicacion: 'El ensamblador es la forma escrita, para personas; el código máquina son los bytes.',
    },
    {
      termino: 'instruccion',
      vinculo: 'presupone',
      explicacion: 'Es una fila de instrucciones codificadas.',
    },
  ],
  citas: [{ recurso: 'cmu-15213-2015-05-machine-basics', lugar: 'diapositiva 11' }],
});
