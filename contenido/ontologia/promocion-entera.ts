import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'promocion-entera',
  nombre: 'promoción entera',
  ingles: 'integral promotion',
  variantes: ['promociones enteras', 'promoción'],
  necesidad: 'Se suman dos `char` y el resultado no cabe en un `char`. Resulta que tampoco es un `char`.',
  definicion:
    'La conversión a `int` de los enteros más pequeños, de los `bool` y de los `enum` sin ámbito antes de operar con ellos. Si en un `int` no cupieran todos sus valores, se usa `unsigned`.',
  frontera:
    'Conserva siempre el valor. Convertir después el `int` en el tipo pequeño ya no es una promoción, y puede perder.',
  falsosAmigos: [
    {
      palabra: 'promoción',
      idioma: 'es',
      aclaracion: 'No es una mejora ni una oferta. El valor pasa a un tipo más ancho y vale lo mismo.',
    },
  ],
  lenguajes: {
    c: {
      como: "La misma regla. Un carácter como `'a'` ya es un `int` sin promocionar nada.",
      codigo: 'char c = 1;\nsizeof(c + c);  // 4',
    },
    cpp: {
      como: 'Alcanza también a `bool`, a los `enum` sin ámbito y a los campos de bits.',
      codigo: 'char c = 1;\nsizeof(c + c);  // 4',
    },
    java: {
      como: 'La suma de dos `byte` es un `int`, y para guardarla en un `byte` hay que escribir la conversión.',
    },
    python: { noExiste: 'Solo hay un tipo entero.' },
    rust: { noExiste: 'La suma de dos `u8` es un `u8`, y si no cabe es un error.' },
    cuda: { como: 'Las mismas que en C++, en el código de la CPU y en el de la GPU.' },
  },
  vecinos: [
    { termino: 'conversion-implicita', vinculo: 'es-un', explicacion: 'Ocurre sin que se escriba nada.' },
    {
      termino: 'conversiones-aritmeticas-habituales',
      vinculo: 'parte-de',
      explicacion: 'Es lo primero que se hace con dos enteros.',
    },
  ],
  citas: [
    { recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.3.7' },
    { recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.3.1.1, párr. 2' },
  ],
});
