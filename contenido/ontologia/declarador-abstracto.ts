import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'declarador-abstracto',
  nombre: 'declarador abstracto',
  ingles: 'abstract declarator',
  variantes: ['declaradores abstractos'],
  necesidad:
    'En `int (*)(double)` hay asteriscos y paréntesis que no rodean a ningún nombre. Para leerlos hay que saber desde dónde se empieza.',
  definicion:
    'Un [[declarador]] sin nombre. Lo que queda son los asteriscos, corchetes y paréntesis, con un hueco en el sitio donde iría.',
  frontera:
    'El hueco está siempre en un solo sitio, y se puede encontrar mirando dónde cabría un nombre. Si no hay ni un asterisco ni un corchete, como en `int`, no hay declarador abstracto.',
  falsosAmigos: [
    {
      palabra: 'clase abstracta',
      idioma: 'es',
      aclaracion:
        'Es una clase de la que no se pueden crear objetos. Aquí «abstracto» solo quiere decir que falta el nombre.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Sale en los moldes, en `sizeof` y en los parámetros sin nombre de un prototipo.',
      codigo: 'void ordenar(int *, int (*)(int, int));',
    },
    cpp: { como: 'Como en C, y además puede llevar referencias y puntos suspensivos.', codigo: 'int (&)[3]' },
    java: { noExiste: 'Los tipos no rodean al nombre, así que al quitarlo no queda ningún hueco.' },
    python: { noExiste: 'No hay declaradores.' },
    rust: { noExiste: 'No hay declaradores.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    { termino: 'declarador', vinculo: 'es-un', explicacion: 'Es uno al que le falta el nombre.' },
    { termino: 'type-id', vinculo: 'parte-de', explicacion: 'Va detrás del tipo base.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.3.2, párr. 1' }],
});
