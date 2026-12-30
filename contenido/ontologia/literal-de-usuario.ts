import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'literal-de-usuario',
  nombre: 'literal de usuario',
  ingles: 'user-defined literal',
  variantes: [
    'literales de usuario',
    'literal definido por el usuario',
    'literales definidos por el usuario',
    'user-defined literal',
    'UDL',
  ],
  necesidad:
    'En `esperar(90)` no se sabe si son segundos o milisegundos. El número está escrito y la unidad está en la cabeza de alguien.',
  definicion:
    'Número, carácter o texto escrito en el programa con un sufijo pegado, como `90s` o `1.5_km`. El sufijo es el nombre de una función que recibe lo escrito y devuelve un valor del tipo que quiera.',
  frontera:
    'Solo vale con lo que está escrito en el programa. Si el número está en una variable, `n_km` es otro nombre y no una llamada. Los sufijos sin guion bajo delante están reservados para la biblioteca.',
  falsosAmigos: [
    {
      palabra: 'sufijo de tipo',
      idioma: 'es',
      aclaracion: 'La `u` de `3u` o la `f` de `1.5f` son del lenguaje y no llaman a ninguna función.',
    },
  ],
  lenguajes: {
    c: { noExiste: 'Solo están los sufijos del lenguaje.' },
    cpp: {
      como: 'Con una función llamada `operator""` y el sufijo.',
      codigo: 'constexpr long double operator""_km(long double n) { return n * 1000; }',
    },
    java: { noExiste: 'Se llama a una función, como `Duration.ofSeconds(90)`.' },
    python: { noExiste: 'Se llama a una función o se multiplica por una unidad.' },
    rust: { noExiste: 'Se llama a una función, como `Duration::from_secs(90)`.' },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'literal',
      vinculo: 'es-un',
      explicacion: 'Es un literal corriente con un sufijo detrás, y pasa por una función antes de usarse.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§12.6' }],
});
