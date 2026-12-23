import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'palabra-reservada',
  nombre: 'palabra reservada',
  ingles: 'reserved word',
  variantes: ['palabras reservadas', 'reserved word', 'reserved words', 'keyword', 'keywords'],
  necesidad:
    'Si `si` pudiera ser el nombre de una variable, al verlo al principio de una línea habría que leer más para saber si empieza una condición.',
  definicion:
    'Una palabra con forma de nombre que un lenguaje se guarda para sí, y que por eso no se puede usar como nombre de nada.',
  frontera:
    'Las palabras blandas o contextuales solo son del lenguaje en algunos sitios, y en los demás son nombres corrientes. Con ellas se añade sintaxis nueva sin estropear los programas que ya usaban esa palabra.',
  falsosAmigos: [],
  lenguajes: {
    c: {
      como: 'Añadir una rompe programas. C99 las añadió con un guion bajo y mayúscula, como `_Bool`, que ya estaban reservados, y C23 ha convertido `bool` en palabra reservada.',
      codigo: 'bool acabado = false;',
    },
    cpp: {
      como: 'Tiene muchas reservadas y unas pocas que solo cuentan en su sitio, como `final` y `override`.',
      codigo: 'int final = 3;  // compila',
    },
    java: {
      como: 'Las más nuevas, como `var`, `record`, `yield` y `sealed`, son contextuales. `goto` está reservada y no se usa.',
      codigo: 'int record = 3;  // compila',
    },
    python: {
      como: 'Las blandas están en `keyword.softkwlist`. En Python 3.14 son `_`, `case`, `match` y `type`.',
      codigo: 'match = [1, 2]',
    },
    rust: {
      como: 'Una reservada se puede usar como nombre si se escribe con `r#` delante. Sirve para llamar a funciones escritas antes de que se reservara.',
      codigo: 'let r#match = 3;',
    },
    cuda: {
      como: 'Es C++, y `__global__` o `__device__` empiezan por dos guiones bajos, que son nombres reservados para el compilador.',
      codigo: '__global__ void suma(int *a);',
    },
  },
  vecinos: [
    {
      termino: 'token',
      vinculo: 'parte-de',
      explicacion:
        'Es una clase de ficha. Su regla va delante de la de los nombres, porque las dos cubren el mismo texto.',
    },
  ],
  citas: [
    { recurso: '06-2021-nystrom-crafting-interpreters-04-scanning', lugar: '§4.7' },
    { recurso: '06-2026-python-full-grammar-specification', lugar: 'comentario del principio' },
    { recurso: '09-2026-jls27', lugar: '§3.9' },
  ],
});
