import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'convencion-de-llamada',
  nombre: 'convención de llamada',
  ingles: 'calling convention',
  variantes: ['convenciones de llamada'],
  necesidad:
    'Dos funciones compiladas por separado, quizá en lenguajes distintos, tienen que ponerse de acuerdo antes de conocerse.',
  definicion:
    'Acuerdo sobre cómo se llama a una función en código máquina: en qué [[registro|registros]] van los argumentos y el resultado, cuáles hay que devolver como estaban y cómo tiene que estar la [[pila]].',
  frontera:
    'Al procesador le da igual. La escribe la ABI, que además habla de tamaños de tipos, formatos de archivo y otras cosas. Dos sistemas con el mismo procesador pueden usar convenciones distintas, como Linux y Windows en x86-64. Dentro de un mismo archivo, el compilador puede saltársela si nadie de fuera lo nota.',
  falsosAmigos: [
    {
      palabra: 'convention',
      idioma: 'en',
      aclaracion: 'En inglés también es un congreso, además de un acuerdo.',
    },
  ],
  lenguajes: null,
  vecinos: [
    {
      termino: 'registro-preservado',
      vinculo: 'presupone',
      explicacion: 'El reparto de registros es una de sus partes.',
    },
    {
      termino: 'isa',
      vinculo: 'se-distingue-de',
      explicacion: 'La ISA dice qué registros hay. La convención, para qué se usa cada uno al llamar.',
    },
  ],
  citas: [
    { recurso: 'system-v-2025-amd64-psabi', lugar: '§3.2' },
    { recurso: 'arm-2026-aapcs64', lugar: '§6' },
    { recurso: 'riscv-2022-elf-psabi', lugar: 'cap. 2' },
  ],
});
