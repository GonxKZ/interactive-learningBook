import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'fuzzing',
  nombre: 'fuzzing',
  ingles: 'fuzzing',
  variantes: ['fuzzer', 'fuzzers', 'fuzz testing', 'prueba con entradas aleatorias'],
  necesidad:
    'Un programa que lee lo que le mandan otros recibe entradas que nadie ha previsto. Con algunas se cae o escribe donde no debe.',
  definicion:
    'Dar a un programa muchísimas entradas raras, que se van cambiando poco a poco, y esperar a que falle.',
  frontera:
    'Los de ahora miran qué partes del código recorre cada entrada y se quedan con las que llegan a un sitio nuevo. No saben si el resultado es correcto. Ven caídas, y lo que vea un sanitizador.',
  falsosAmigos: [
    {
      palabra: 'entradas al azar',
      idioma: 'es',
      aclaracion:
        'Probar completamente al azar es su forma más antigua, y casi nunca pasa de la primera comprobación.',
    },
  ],
  lenguajes: {
    c: {
      como: 'libFuzzer y AFL++.',
    },
    cpp: {
      como: 'Los mismos.',
    },
    java: {
      como: 'Jazzer.',
    },
    python: {
      como: 'Atheris.',
    },
    rust: {
      como: '`cargo-fuzz`, que usa libFuzzer.',
    },
    cuda: {
      noExiste: 'Los corrientes no entran en el código de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'oraculo-de-prueba',
      vinculo: 'presupone',
      explicacion: 'El suyo es que el programa no se caiga.',
    },
    {
      termino: 'sanitizador',
      vinculo: 'se-implementa-con',
      explicacion: 'Le hace caerse en cuanto hace algo mal, y así el fuzzer se entera.',
    },
  ],
  citas: [
    {
      recurso: '06-2026-llvm-libfuzzer-documentation',
      lugar: '«Introduction»',
    },
    {
      recurso: '06-2026-aflplusplus-fuzzing-in-depth',
      lugar: '«Selecting sanitizers»',
    },
  ],
});
