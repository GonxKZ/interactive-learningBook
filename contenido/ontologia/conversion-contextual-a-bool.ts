import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'conversion-contextual-a-bool',
  nombre: 'conversión contextual a bool',
  ingles: 'contextual conversion to bool',
  variantes: ['contextualmente convertido a bool', 'conversión contextual'],
  necesidad: 'Una clase quiere que se la pueda poner en un `if` y no quiere que se la pueda sumar.',
  definicion:
    'La que se hace en un sitio que pide un sí o un no, como la condición de un `if` o un operando de `!`. Se admite si vale `bool t(e);`, y por eso acepta conversiones marcadas con `explicit`.',
  frontera:
    'Depende del sitio. Al pasar un argumento, al devolver y en `bool b = e;` la conversión es la corriente, y `explicit` la detiene.',
  falsosAmigos: [
    {
      palabra: 'contextual',
      idioma: 'es',
      aclaracion:
        'No depende de lo que valgan las variables ni de lo que haga el programa. Depende de en qué parte de la gramática está escrita la expresión.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'En un `if` se compara con cero, y no hay clases que convertir.' },
    cpp: {
      como: 'En `if`, `while`, `for`, `!`, `&&`, `||`, `?:`, `static_assert` y alguno más.',
      codigo: 'if (fichero) leer();',
    },
    java: { noExiste: 'La condición tiene que ser un `boolean`.' },
    python: { como: 'Un `if` llama a `__bool__`, y si no hay, a `__len__`.' },
    rust: { noExiste: 'La condición tiene que ser un `bool`.' },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    {
      termino: 'conversion-implicita',
      vinculo: 'se-distingue-de',
      explicacion: 'La implícita no puede usar una función con `explicit`.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.3.1, párr. 4' }],
});
