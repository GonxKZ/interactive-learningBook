import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'identificador',
  nombre: 'identificador',
  ingles: 'identifier',
  variantes: ['identifier'],
  necesidad:
    'Si escribes `sadlo` donde querías `saldo`, el compilador lee una palabra bien formada que no se refiere a nada. Para contar qué ha pasado hace falta llamar de una manera a la palabra escrita y de otra a la palabra que ya señala algo.',
  definicion:
    'Palabra formada según las reglas del lenguaje para poder usarse como [[nombre]]. En casi todos es una ristra de letras, cifras y guiones bajos que no empieza por cifra y que no es una palabra reservada.',
  frontera:
    'Que una palabra tenga la forma correcta no significa que se pueda usar. En C y en C++, las que empiezan por dos guiones bajos, o por uno y una mayúscula, están reservadas para el compilador y su biblioteca. Y las letras no son solo las inglesas, así que `año` vale en todos los lenguajes que se comparan aquí.',
  falsosAmigos: [
    {
      palabra: 'nombre',
      idioma: 'es',
      aclaracion:
        'Se usan como si fueran lo mismo. Un identificador pasa a ser un nombre cuando una declaración lo asocia a algo, y el mismo identificador puede nombrar cosas distintas en dos partes del programa.',
    },
    {
      palabra: 'ID',
      idioma: 'en',
      aclaracion:
        'El número de un proceso o la clave de una fila también se llaman identificadores. Son datos que el programa maneja mientras corre, y estos son palabras del texto que casi siempre desaparecen al compilar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Mayúsculas y minúsculas cuentan como letras distintas, y no hay un límite de longitud. Que se pueda usar `$` depende de cada compilador.',
      codigo: 'int saldo;\nint Saldo;   /* otro identificador, otra variable */',
    },
    cpp: {
      como: 'Los mismos que en C, salvo por la lista de palabras reservadas. `final`, `override`, `import` y `module` son identificadores corrientes que solo significan otra cosa en determinados lugares.',
      codigo: 'int final = 3;   // vale, aunque no sea buena idea',
    },
    java: {
      como: 'Admite además el signo `$`, que por costumbre se deja para el código que generan los programas. Un guion bajo solo, `_`, es una palabra reservada.',
    },
    python: {
      como: 'Admite letras de cualquier alfabeto y distingue mayúsculas. Los que empiezan y acaban con dos guiones bajos, como `__init__`, los usa el propio lenguaje.',
      codigo:
        'class Cuenta:\n    def __init__(self):   # lo llama Python al crear el objeto\n        self.saldo = 0',
    },
    rust: {
      como: 'Un `r#` delante deja usar como identificador casi cualquier palabra reservada. No forma parte de él, así que sirve para llamar a código escrito cuando esa palabra aún no lo estaba.',
      codigo: 'let r#match = 3;\nprintln!("{}", r#match);',
    },
    cuda: {
      como: 'Los de C++. Las palabras con las que marca funciones y variables, como `__global__` o `__device__`, tienen la forma que C++ reserva al compilador, y por eso no chocan con las de nadie.',
    },
  },
  vecinos: [
    {
      termino: 'nombre',
      vinculo: 'se-distingue-de',
      explicacion:
        'El identificador es la palabra. El nombre es esa palabra cuando una declaración le ha dado algo que señalar.',
    },
  ],
  citas: [
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.4.2.1, párr. 2, 4 y 7' },
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§5.10' },
    { recurso: '09-2026-jls27', lugar: '§3.8' },
    { recurso: '10-2026-the-rust-reference-print', lugar: '«Identifiers»' },
  ],
});
