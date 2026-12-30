import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'upvalue',
  nombre: 'upvalue',
  ingles: 'upvalue',
  variantes: ['upvalues'],
  necesidad:
    'Las variables de una función están en la pila y desaparecen cuando la función vuelve. Una función creada dentro puede seguir usándolas después. Ponerlas todas en la memoria dinámica lo resuelve y hace pagar también a las que nadie captura.',
  definicion:
    'La celda a través de la que una función usa una variable de otra. Mientras la variable está en la pila, guarda en qué lugar. Cuando va a desaparecer de allí, el valor pasa a la celda.',
  frontera:
    'No es una copia de la variable. En cada momento la variable está en un solo sitio, y todas las funciones que la usan comparten la celda. La función que la declara no pasa por ella. Lee la pila directamente.',
  falsosAmigos: [
    {
      palabra: 'value',
      idioma: 'en',
      aclaracion:
        'Pese al nombre, a lo que se llega con él es a la variable, que puede cambiar, y no a un valor fijo.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'No hay funciones dentro de otras, salvo como extensión de GCC.' },
    cpp: {
      como: 'Con `[&n]` la función guarda una referencia y nadie muda la variable. Si se usa después de que desaparezca, el comportamiento es indefinido.',
    },
    java: { como: 'No hace falta. La variable no puede cambiar, y basta con copiarla.' },
    python: {
      como: 'Usa celdas que no se mudan. La variable compartida está en la suya desde el principio.',
      codigo: 'def contador():\n    n = 0          # MAKE_CELL\n    return lambda: n',
    },
    rust: {
      noExiste:
        'El compilador exige que la variable viva más que la función, o que se la lleve entera con `move`.',
    },
    cuda: { noExiste: 'Las lambdas copian lo que capturan.' },
  },
  vecinos: [
    {
      termino: 'clausura',
      vinculo: 'parte-de',
      explicacion: 'Una clausura es un código y la lista de sus *upvalues*.',
    },
    {
      termino: 'variable-libre',
      vinculo: 'se-implementa-con',
      explicacion: 'Cada variable libre de la función se usa a través de uno.',
    },
  ],
  citas: [
    { recurso: '06-2005-ierusalimschy-implementation-of-lua-5-0', lugar: '§5, pág. 8 a 10' },
    { recurso: '06-2021-nystrom-crafting-interpreters-25-closures', lugar: '§25.2 y §25.4' },
  ],
});
