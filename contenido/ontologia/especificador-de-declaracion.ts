import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'especificador-de-declaracion',
  nombre: 'especificador de declaración',
  ingles: 'declaration specifier',
  variantes: ['especificadores', 'especificadores de declaración', 'tipo base'],
  necesidad:
    'En `static const int a, *b;` las tres primeras palabras valen para los dos nombres y el asterisco para uno. Hay que poder hablar de las primeras sin arrastrar lo demás.',
  definicion:
    'Cada una de las palabras con las que empieza una [[declaracion|declaración]] antes de llegar al primer nombre, `int`, `const`, `static`, `unsigned`. Juntas dan el tipo del que parten todos los nombres y dicen cosas sobre ellos.',
  frontera:
    'El asterisco no es uno, aunque se escriba pegado a `int`. El orden entre ellos da igual. `const int` e `int const` son lo mismo.',
  falsosAmigos: [
    {
      palabra: 'especificador de formato',
      idioma: 'es',
      aclaracion: 'Es el `%d` de `printf`, y no tiene que ver con las declaraciones.',
    },
  ],
  lenguajes: {
    c: {
      como: 'El tipo, `const` y `volatile`, y dónde vive o desde dónde se ve el objeto, como `static` o `extern`.',
      codigo: 'static const unsigned long veces;',
    },
    cpp: {
      como: 'Los de C, y además `constexpr`, `inline`, `virtual`, `friend`, `explicit` o `typedef`, según lo que se declare.',
    },
    java: {
      como: 'Se llaman modificadores y van delante del tipo.',
      codigo: 'private static final int LIMITE = 10;',
    },
    python: { noExiste: 'No hay declaraciones con tipo por delante.' },
    rust: { como: 'Son palabras sueltas, `pub`, `static`, `mut`, con un sitio fijo para cada una.' },
    cuda: { como: 'Los de C++, más `__device__`, `__shared__` y compañía, que dicen en qué memoria vive.' },
  },
  vecinos: [
    {
      termino: 'declarador',
      vinculo: 'se-distingue-de',
      explicacion: 'El declarador rodea al nombre y cambia el tipo solo para él.',
    },
    { termino: 'declaracion', vinculo: 'parte-de', explicacion: 'Es su principio.' },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§9.2.1' }],
});
