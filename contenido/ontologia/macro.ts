import { definirTermino } from '#dominio/ontologia/termino.ts';

export default definirTermino({
  id: 'macro',
  nombre: 'macro',
  ingles: 'macro',
  variantes: ['macros'],
  necesidad:
    'Hay cosas que se quieren escribir una vez y ninguna función puede hacer. Elegir qué trozo se compila, saber en qué línea se está o convertir en texto la expresión que se ha escrito.',
  definicion:
    'Un nombre que el [[preprocesador]] sustituye por otras fichas. Puede tener parámetros, y entonces se escribe como una llamada. Donde estaba el parámetro se pone el argumento tal como se escribió, sin calcularlo.',
  frontera:
    'No es una función. No tiene tipo, ni dirección, ni variables propias, y si repite un parámetro repite el argumento con sus efectos. Tampoco es una constante, porque el compilador nunca llega a ver su nombre.',
  falsosAmigos: [
    {
      palabra: 'macro',
      idioma: 'es',
      aclaracion:
        'En una hoja de cálculo es una lista de órdenes grabada, un programa pequeño. Se ejecuta, y la de C desaparece antes de que haya nada que ejecutar.',
    },
  ],
  lenguajes: {
    c: {
      como: 'Se escribe con `#define`. Dentro, `#x` convierte el argumento en texto y `a##b` pega dos fichas.',
      codigo: '#define CUADRADO(x) ((x) * (x))',
    },
    cpp: {
      como: 'Igual que en C. Para casi todo hay otra manera, como `constexpr`, `inline` o las plantillas. Un [[modulo|módulo]] no las exporta.',
    },
    java: {
      noExiste: 'Las constantes son campos `static final`, y para lo demás hay métodos.',
    },
    python: {
      noExiste:
        'Una función puede recibir otra función sin ejecutarla, y con eso se cubren muchos de sus usos.',
    },
    rust: {
      como: 'Se definen con `macro_rules!` y se llaman con una exclamación, como `println!`. El compilador las sustituye sobre las fichas, y las variables que declaran dentro no se mezclan con las de quien las usa.',
      codigo: 'macro_rules! cuadrado {\n    ($x:expr) => {{\n        let v = $x;\n        v * v\n    }};\n}',
    },
    cuda: {
      como: 'Como en C++. `__global__` y `__device__` son macros que se convierten en atributos del compilador.',
    },
  },
  vecinos: [
    {
      termino: 'preprocesador',
      vinculo: 'parte-de',
      explicacion: 'Solo él las ve. Cuando termina, ya no queda ninguna.',
    },
    {
      termino: 'funcion',
      vinculo: 'se-distingue-de',
      explicacion:
        'Una función recibe el valor del argumento, calculado una vez. La macro recibe lo que has escrito.',
    },
  ],
  citas: [{ recurso: '04-especificacion-2024-wg14-c23-n3220', lugar: '§6.10.5' }],
});
