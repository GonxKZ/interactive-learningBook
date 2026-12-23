import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'prueba-de-mutacion',
  nombre: 'prueba de mutación',
  ingles: 'mutation testing',
  variantes: ['pruebas de mutación', 'mutante', 'mutantes', 'mutation testing'],
  necesidad: 'Un programa pasa todas sus pruebas. Falta saber si las pasaría también estando mal.',
  definicion:
    'Estropear el programa a propósito, con un cambio pequeño cada vez, y contar cuántos de esos cambios notan las pruebas.',
  frontera:
    'Mide las pruebas, y no el programa. No siempre se puede llegar al cien por cien, porque hay cambios que dejan el programa haciendo lo mismo.',
  falsosAmigos: [
    {
      palabra: 'mutación',
      idioma: 'es',
      aclaracion:
        'En el fuzzing también se habla de mutar, y lo que cambia allí es la entrada. Aquí cambia el programa.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Mull, sobre el código de LLVM.',
    },
    cpp: {
      como: 'Mull.',
    },
    java: {
      como: 'PIT.',
    },
    python: {
      como: '`mutmut` y `cosmic-ray`.',
    },
    rust: {
      como: '`cargo-mutants`.',
    },
    cuda: {
      noExiste: 'Las corrientes no cambian el código de la GPU.',
    },
  },
  vecinos: [
    {
      termino: 'oraculo-de-prueba',
      vinculo: 'presupone',
      explicacion: 'Un mutante muere cuando el oráculo dice que no.',
    },
  ],
  citas: [
    {
      recurso: 'mckenney-2026-perfbook',
      lugar: '§9.5.5.3, p. 192',
    },
  ],
});
