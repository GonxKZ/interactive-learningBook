import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'expresion-constante',
  nombre: 'expresión constante',
  ingles: 'constant expression',
  variantes: ['expresiones constantes'],
  necesidad:
    'El tamaño de un array o el argumento de una plantilla hay que saberlos antes de que el programa exista. Hace falta decir qué cuentas puede hacer el compilador por su lado y cuáles no.',
  definicion:
    'Una expresión que el compilador puede calcular entera siguiendo las reglas del lenguaje, sin datos que lleguen al ejecutar y sin hacer nada indefinido por el camino.',
  frontera:
    'Que se pueda calcular no obliga a calcularla. Obliga el sitio, si es uno que necesita el valor. En los demás, el compilador elige.',
  falsosAmigos: [
    {
      palabra: 'constante',
      idioma: 'es',
      aclaracion:
        'Una variable `const` no siempre lo es. Con `const int n = leer();` nadie sabe cuánto vale `n` hasta que se ejecuta.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Las de C son más pobres. No puede haber una llamada, ni siquiera a una función que solo sume.',
      codigo: 'enum { LADO = 8, CASILLAS = LADO * LADO };',
    },
    cpp: {
      como: 'Admite llamadas a funciones `constexpr`, bucles y hasta memoria que se pida y se libere.',
      codigo: 'constexpr int casillas = cuadrado(8);',
    },
    java: {
      como: 'Solo números y textos con operadores, sin llamadas. Los usa `case`.',
      codigo: 'static final int CASILLAS = 8 * 8;',
    },
    python: { noExiste: 'No hay sitios que pidan un valor antes de ejecutar.' },
    rust: {
      como: 'Lo que va detrás de `const` o entre los corchetes de un array. Puede llamar a funciones `const fn`.',
      codigo: 'const CASILLAS: usize = cuadrado(8);',
    },
    cuda: { como: 'Como en C++.' },
  },
  vecinos: [
    {
      termino: 'evaluacion-constante',
      vinculo: 'se-distingue-de',
      explicacion: 'Esta es la expresión. Aquella es el momento en que el compilador la calcula.',
    },
  ],
  citas: [{ recurso: '07-spec-2023-wg21-cpp23-n4950', lugar: '§7.7, párrs. 5 y 13' }],
});
