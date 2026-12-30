import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'deduccion-del-tipo-de-retorno',
  nombre: 'deducción del tipo de retorno',
  ingles: 'return type deduction',
  variantes: ['deducir el tipo de retorno', 'deducción del retorno'],
  necesidad:
    'Una lambda de una línea no dice lo que devuelve y nadie lo echa de menos. Con una función corriente pasaba lo mismo y C++11 obligaba a escribirlo.',
  definicion:
    'Lo que hace el compilador cuando una función declara `auto` donde iría lo que devuelve. Mira cada `return` y saca el tipo como si fuera el de una variable.',
  frontera:
    'Todos los `return` tienen que dar el mismo tipo, y no se busca uno que valga para todos. Hasta que no se ha visto el cuerpo no se puede llamar a la función.',
  falsosAmigos: [],
  lenguajes: {
    c: { noExiste: 'Una función tiene que decir lo que devuelve.' },
    cpp: {
      como: 'Desde C++14. En las lambdas, desde C++11.',
      codigo: 'auto mitad(int n) { return n / 2.0; }',
    },
    java: { noExiste: 'Solo en las lambdas. Un método tiene que decir lo que devuelve.' },
    python: { noExiste: 'Las funciones no tienen un tipo de retorno que comprobar.' },
    rust: { noExiste: 'Solo en las clausuras. Una `fn` tiene que decir lo que devuelve.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'especificador-auto',
      vinculo: 'presupone',
      explicacion: 'Usa las mismas reglas que una variable declarada con `auto`.',
    },
    {
      termino: 'inferencia-de-tipos',
      vinculo: 'es-un',
      explicacion: 'Deduce lo que sale de la función, y nunca lo que entra.',
    },
  ],
  citas: [
    { recurso: '08-spec-2026-eel-dcl-spec-auto', lugar: 'dcl.spec.auto.general, párrs. 4, 10 y 13' },
    { recurso: '08-paper-2013-merrill-n3638-return-deduction', lugar: '«Multiple returns» y «Recursion»' },
  ],
});
