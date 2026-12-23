import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prvalue',
  nombre: 'prvalue',
  ingles: 'prvalue',
  variantes: ['prvalues', 'pure rvalue', 'rvalue puro'],
  necesidad:
    'En `x = a + b`, la suma no es ninguna variable. Es un valor que hay que calcular y poner en algún sitio, y todavía no está en ninguno.',
  definicion:
    'Expresión que calcula un valor o dice cómo empieza un objeto, sin designar ninguno. Lo son `42`, `a + b`, `i++` y una llamada que devuelve por valor.',
  frontera:
    'Un literal no siempre lo es. `"abc"` es un array guardado en la memoria, y es un lvalue. Y un prvalue de una clase no es un objeto temporal. El temporal aparece solo si hace falta uno.',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion: 'El valor puede ser distinto cada vez. `leer()` es un prvalue si devuelve un entero.',
    },
  ],
  lenguajes: {
    c: { como: 'Se le llama «el valor de una expresión», y a veces *rvalue*.' },
    cpp: { como: 'Es una de las tres, y `decltype((e))` da el tipo sin `&`.', codigo: 'int n = 42;' },
    java: { noExiste: 'Se habla de valores.' },
    python: { noExiste: 'Toda expresión da un objeto que ya está en algún sitio.' },
    rust: { como: 'Se llama *value expression*.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'categoria-de-valor',
      vinculo: 'es-un',
      explicacion: 'Es la de lo que aún no está en ningún sitio.',
    },
    {
      termino: 'lvalue',
      vinculo: 'se-distingue-de',
      explicacion: 'El lvalue dice dónde está algo. Este dice cuánto vale o cómo se hace.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.2.1, párr. 1' }],
});
